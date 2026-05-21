import os, json, bcrypt, string, random
from datetime import timedelta
from functools import wraps
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager, create_access_token, jwt_required,
    get_jwt_identity, get_jwt
)
from dotenv import load_dotenv
import pymysql
from pymysql.cursors import DictCursor
from slugify import slugify
from werkzeug.utils import secure_filename

load_dotenv()

app = Flask(__name__)
CORS(app, origins=[os.getenv('FRONTEND_URL', 'http://localhost:5173')],
     supports_credentials=True)

app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'dev-secret')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=7)
app.config['UPLOAD_FOLDER'] = os.path.join(os.path.dirname(__file__), 'uploads')
app.config['MAX_CONTENT_LENGTH'] = int(os.getenv('MAX_CONTENT_LENGTH', 16*1024*1024))

jwt = JWTManager(app)
ALLOWED = {'jpg', 'jpeg', 'png', 'gif', 'webp'}

os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# ── DB ──────────────────────────────────────────
def get_db():
    return pymysql.connect(
        host=os.getenv('DB_HOST', 'localhost'),
        port=int(os.getenv('DB_PORT', 3306)),
        user=os.getenv('DB_USER', 'root'),
        password=os.getenv('DB_PASS', ''),
        database=os.getenv('DB_NAME', 'techsecond'),
        charset='utf8mb4',
        cursorclass=DictCursor,
        autocommit=True
    )

def query(sql, params=(), one=False, commit=False):
    db = get_db()
    try:
        with db.cursor() as cur:
            cur.execute(sql, params)
            if commit:
                db.commit()
                return cur.lastrowid
            return cur.fetchone() if one else cur.fetchall()
    finally:
        db.close()

# ── Helpers ─────────────────────────────────────
def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED

def gen_order_code():
    return 'TS' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))

def format_price(n):
    return f"{int(n):,}".replace(',', '.') + ' ₫'

def admin_required():
    def decorator(fn):
        @wraps(fn)
        @jwt_required()
        def wrapper(*args, **kwargs):
            claims = get_jwt()
            if claims.get('role') != 'admin':
                return jsonify(error='Không có quyền truy cập'), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator

def condition_label(grade):
    m = {'like_new': ('Như mới', 'success'), 'good': ('Tốt', 'primary'),
         'fair': ('Khá', 'warning'), 'acceptable': ('Còn dùng', 'secondary')}
    return m.get(grade, ('N/A', 'secondary'))

# ── AUTH ────────────────────────────────────────
@app.post('/api/auth/register')
def register():
    d = request.json or {}
    username = (d.get('username') or '').strip()
    email    = (d.get('email') or '').strip()
    password = d.get('password') or ''
    full_name = (d.get('full_name') or '').strip()
    phone    = (d.get('phone') or '').strip()

    if not username or not email or not password:
        return jsonify(error='Thiếu thông tin bắt buộc'), 400
    if len(password) < 6:
        return jsonify(error='Mật khẩu tối thiểu 6 ký tự'), 400

    exists = query("SELECT id FROM users WHERE username=%s OR email=%s", (username, email), one=True)
    if exists:
        return jsonify(error='Username hoặc email đã tồn tại'), 409

    pw_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    uid = query("INSERT INTO users (username,email,password_hash,full_name,phone) VALUES (%s,%s,%s,%s,%s)",
                (username, email, pw_hash, full_name, phone), commit=True)

    token = create_access_token(identity=str(uid), additional_claims={'role': 'user'})
    return jsonify(token=token, user={'id': uid, 'username': username,
                                      'email': email, 'role': 'user', 'full_name': full_name}), 201

@app.post('/api/auth/login')
def login():
    d = request.json or {}
    login_id = (d.get('login') or '').strip()
    password = d.get('password') or ''

    user = query("SELECT * FROM users WHERE username=%s OR email=%s",
                 (login_id, login_id), one=True)
    if not user:
        return jsonify(error='Tên đăng nhập hoặc mật khẩu không đúng'), 401
    if not int(user.get('is_active', 1)):
        return jsonify(error='Tài khoản đã bị khóa'), 403
    if not bcrypt.checkpw(password.encode(), user['password_hash'].encode()):
        return jsonify(error='Tên đăng nhập hoặc mật khẩu không đúng'), 401

    token = create_access_token(str(user['id']), additional_claims={'role': user['role']})
    return jsonify(token=token, user={
        'id': user['id'], 'username': user['username'], 'email': user['email'],
        'full_name': user['full_name'], 'phone': user['phone'],
        'role': user['role'], 'avatar': user['avatar']
    })

@app.get('/api/auth/me')
@jwt_required()
def me():
    uid = get_jwt_identity()
    user = query("SELECT id,username,email,full_name,phone,address,avatar,role FROM users WHERE id=%s", (uid,), one=True)
    if not user:
        return jsonify(error='User not found'), 404
    return jsonify(user)

@app.put('/api/auth/profile')
@jwt_required()
def update_profile():
    uid = get_jwt_identity()
    d = request.json or {}
    query("UPDATE users SET full_name=%s, phone=%s, address=%s WHERE id=%s",
          (d.get('full_name',''), d.get('phone',''), d.get('address',''), uid), commit=True)
    return jsonify(ok=True)

@app.put('/api/auth/change-password')
@jwt_required()
def change_password():
    uid = get_jwt_identity()
    d = request.json or {}
    user = query("SELECT password_hash FROM users WHERE id=%s", (uid,), one=True)
    if not bcrypt.checkpw((d.get('current_password','') ).encode(), user['password_hash'].encode()):
        return jsonify(error='Mật khẩu hiện tại không đúng'), 400
    new_hash = bcrypt.hashpw(d['new_password'].encode(), bcrypt.gensalt()).decode()
    query("UPDATE users SET password_hash=%s WHERE id=%s", (new_hash, uid), commit=True)
    return jsonify(ok=True)

# ── CATEGORIES ──────────────────────────────────
@app.get('/api/categories')
def get_categories():
    cats = query("SELECT * FROM categories WHERE is_active=1 ORDER BY sort_order,name")
    return jsonify(cats)

@app.post('/api/admin/categories')
@admin_required()
def add_category():
    d = request.json or {}
    name = (d.get('name') or '').strip()
    if not name: return jsonify(error='Tên không được trống'), 400
    sl = slugify(name, allow_unicode=True)
    query("INSERT INTO categories (name,slug,icon,sort_order) VALUES (%s,%s,%s,%s)",
          (name, sl, d.get('icon','fas fa-box'), d.get('sort_order',0)), commit=True)
    return jsonify(ok=True), 201

@app.delete('/api/admin/categories/<int:cid>')
@admin_required()
def del_category(cid):
    query("DELETE FROM categories WHERE id=%s", (cid,), commit=True)
    return jsonify(ok=True)

# ── PRODUCTS ────────────────────────────────────
@app.get('/api/products')
def get_products():
    page     = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 12))
    search   = request.args.get('q', '').strip()
    cat_slug = request.args.get('category', '').strip()
    cond     = request.args.get('condition', '').strip()
    sort     = request.args.get('sort', 'newest')
    featured = request.args.get('featured', '')
    min_p    = request.args.get('min_price', 0)
    max_p    = request.args.get('max_price', 0)

    where, params = ['p.is_active=1'], []
    if search:   where.append('p.name LIKE %s'); params.append(f'%{search}%')
    if cond:     where.append('p.condition_grade=%s'); params.append(cond)
    if featured: where.append('p.is_featured=1')
    if min_p:    where.append('p.price>=%s'); params.append(min_p)
    if max_p:    where.append('p.price<=%s'); params.append(max_p)
    if cat_slug:
        cat = query("SELECT id FROM categories WHERE slug=%s", (cat_slug,), one=True)
        if cat: where.append('p.category_id=%s'); params.append(cat['id'])

    order_map = {'price_asc':'p.price ASC','price_desc':'p.price DESC','popular':'p.views DESC'}
    order = order_map.get(sort, 'p.created_at DESC')
    w_sql = ' AND '.join(where)

    total = query(f"SELECT COUNT(*) as n FROM products p WHERE {w_sql}", params, one=True)['n']
    offset = (page - 1) * per_page
    products = query(
        f"SELECT p.*, c.name as cat_name FROM products p LEFT JOIN categories c ON p.category_id=c.id WHERE {w_sql} ORDER BY {order} LIMIT %s OFFSET %s",
        params + [per_page, offset]
    )
    for p in products:
        if isinstance(p['images'], str): p['images'] = json.loads(p['images'] or '[]')
        if isinstance(p['specs'], str):  p['specs']  = json.loads(p['specs']  or '{}')
        p['condition_info'] = condition_label(p['condition_grade'])
        p['discount_pct'] = int((1 - p['price']/p['original_price'])*100) if p.get('original_price') and p['original_price'] > p['price'] else 0

    return jsonify({'products': products, 'total': total, 'page': page, 'per_page': per_page, 'total_pages': -(-total//per_page)})

@app.get('/api/products/<slug>')
def get_product(slug):
    p = query("SELECT p.*, c.name as cat_name, c.slug as cat_slug FROM products p LEFT JOIN categories c ON p.category_id=c.id WHERE p.slug=%s AND p.is_active=1", (slug,), one=True)
    if not p: return jsonify(error='Không tìm thấy'), 404
    query("UPDATE products SET views=views+1 WHERE slug=%s", (slug,), commit=True)
    if isinstance(p['images'], str): p['images'] = json.loads(p['images'] or '[]')
    if isinstance(p['specs'], str):  p['specs']  = json.loads(p['specs'] or '{}')
    p['condition_info'] = condition_label(p['condition_grade'])
    p['discount_pct'] = int((1-p['price']/p['original_price'])*100) if p.get('original_price') and p['original_price'] > p['price'] else 0

    related = query("SELECT id,name,slug,price,original_price,images,condition_grade,brand,is_featured FROM products WHERE category_id=%s AND id!=%s AND is_active=1 ORDER BY RAND() LIMIT 4", (p['category_id'], p['id']))
    for r in related:
        if isinstance(r['images'], str): r['images'] = json.loads(r['images'] or '[]')
    p['related'] = related
    return jsonify(p)

@app.get('/api/search')
def search():
    q = request.args.get('q','').strip()
    if len(q) < 2: return jsonify([])
    products = query("SELECT id,name,slug,price,images FROM products WHERE is_active=1 AND name LIKE %s ORDER BY is_featured DESC,views DESC LIMIT 8", (f'%{q}%',))
    for p in products:
        if isinstance(p['images'], str): p['images'] = json.loads(p['images'] or '[]')
    return jsonify(products)

# ── ADMIN PRODUCTS ───────────────────────────────
@app.get('/api/admin/products')
@admin_required()
def admin_products():
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 20))
    search = request.args.get('q', '').strip()
    cat = request.args.get('cat', '')
    where, params = [], []
    if search: where.append('p.name LIKE %s'); params.append(f'%{search}%')
    if cat: where.append('p.category_id=%s'); params.append(cat)
    w = ('WHERE ' + ' AND '.join(where)) if where else ''
    total = query(f"SELECT COUNT(*) as n FROM products p {w}", params, one=True)['n']
    offset = (page-1)*per_page
    products = query(f"SELECT p.*,c.name as cat_name FROM products p LEFT JOIN categories c ON p.category_id=c.id {w} ORDER BY p.created_at DESC LIMIT %s OFFSET %s", params+[per_page, offset])
    for p in products:
        if isinstance(p['images'], str): p['images'] = json.loads(p['images'] or '[]')
    return jsonify({'products': products, 'total': total, 'total_pages': -(-total//per_page)})

@app.post('/api/admin/products')
@admin_required()
def add_product():
    d = request.json or {}
    name = (d.get('name') or '').strip()
    if not name or not d.get('price'): return jsonify(error='Thiếu thông tin'), 400
    base_slug = slugify(name, allow_unicode=True)
    sl = base_slug; i = 1
    while query("SELECT id FROM products WHERE slug=%s", (sl,), one=True):
        sl = f"{base_slug}-{i}"; i += 1
    pid = query(
        "INSERT INTO products (name,slug,description,price,original_price,category_id,brand,model_name,condition_grade,stock,images,specs,is_featured) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)",
        (name, sl, d.get('description',''), d['price'], d.get('original_price') or None,
         d.get('category_id') or None, d.get('brand',''), d.get('model_name',''),
         d.get('condition_grade','good'), d.get('stock',1),
         json.dumps(d.get('images',[])), json.dumps(d.get('specs',{})), 1 if d.get('is_featured') else 0),
        commit=True
    )
    return jsonify(id=pid), 201

@app.put('/api/admin/products/<int:pid>')
@admin_required()
def update_product(pid):
    d = request.json or {}
    query("UPDATE products SET name=%s,description=%s,price=%s,original_price=%s,category_id=%s,brand=%s,model_name=%s,condition_grade=%s,stock=%s,images=%s,specs=%s,is_featured=%s,is_active=%s WHERE id=%s",
          (d.get('name'), d.get('description',''), d.get('price'), d.get('original_price') or None,
           d.get('category_id') or None, d.get('brand',''), d.get('model_name',''),
           d.get('condition_grade','good'), d.get('stock',1),
           json.dumps(d.get('images',[])), json.dumps(d.get('specs',{})),
           1 if d.get('is_featured') else 0, 1 if d.get('is_active',True) else 0, pid), commit=True)
    return jsonify(ok=True)

@app.delete('/api/admin/products/<int:pid>')
@admin_required()
def delete_product(pid):
    query("UPDATE products SET is_active=0 WHERE id=%s", (pid,), commit=True)
    return jsonify(ok=True)

# ── UPLOAD ──────────────────────────────────────
@app.post('/api/upload')
@jwt_required()
def upload_file():
    if 'file' not in request.files: return jsonify(error='No file'), 400
    f = request.files['file']
    if not f or not allowed_file(f.filename): return jsonify(error='Invalid file'), 400
    import uuid
    ext = f.filename.rsplit('.', 1)[1].lower()
    fname = f"{uuid.uuid4().hex}.{ext}"
    folder = request.form.get('folder', 'products')
    dest = os.path.join(app.config['UPLOAD_FOLDER'], folder)
    os.makedirs(dest, exist_ok=True)
    f.save(os.path.join(dest, fname))
    return jsonify(path=f"uploads/{folder}/{fname}")

@app.get('/uploads/<path:filename>')
def serve_upload(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

# ── CART ────────────────────────────────────────
@app.get('/api/cart')
@jwt_required()
def get_cart():
    uid = get_jwt_identity()
    items = query(
        "SELECT c.id, c.product_id, c.quantity, p.name, p.price, p.stock, p.images, p.slug FROM cart c JOIN products p ON c.product_id=p.id WHERE c.user_id=%s AND p.is_active=1",
        (uid,)
    )
    for item in items:
        if isinstance(item['images'], str): item['images'] = json.loads(item['images'] or '[]')
    return jsonify(items)

@app.post('/api/cart')
@jwt_required()
def add_to_cart():
    uid = get_jwt_identity()
    d = request.json or {}
    pid = d.get('product_id')
    qty = max(1, int(d.get('quantity', 1)))
    product = query("SELECT id,stock FROM products WHERE id=%s AND is_active=1", (pid,), one=True)
    if not product: return jsonify(error='Sản phẩm không tồn tại'), 404
    if product['stock'] < 1: return jsonify(error='Hết hàng'), 400
    query("INSERT INTO cart (user_id,product_id,quantity) VALUES (%s,%s,%s) ON DUPLICATE KEY UPDATE quantity=quantity+%s",
          (uid, pid, qty, qty), commit=True)
    return jsonify(ok=True)

@app.put('/api/cart/<int:pid>')
@jwt_required()
def update_cart(pid):
    uid = get_jwt_identity()
    qty = int((request.json or {}).get('quantity', 1))
    if qty < 1:
        query("DELETE FROM cart WHERE user_id=%s AND product_id=%s", (uid, pid), commit=True)
    else:
        query("UPDATE cart SET quantity=%s WHERE user_id=%s AND product_id=%s", (qty, uid, pid), commit=True)
    return jsonify(ok=True)

@app.delete('/api/cart/<int:pid>')
@jwt_required()
def remove_from_cart(pid):
    uid = get_jwt_identity()
    query("DELETE FROM cart WHERE user_id=%s AND product_id=%s", (uid, pid), commit=True)
    return jsonify(ok=True)

# ── ORDERS ──────────────────────────────────────
@app.post('/api/orders')
@jwt_required()
def create_order():
    uid = get_jwt_identity()
    d = request.json or {}
    cart = query("SELECT c.*,p.price,p.name,p.images,p.stock FROM cart c JOIN products p ON c.product_id=p.id WHERE c.user_id=%s AND p.is_active=1", (uid,))
    if not cart: return jsonify(error='Giỏ hàng trống'), 400
    total = sum(float(i['price'])*int(i['quantity']) for i in cart)
    code = gen_order_code()
    while query("SELECT id FROM orders WHERE order_code=%s", (code,), one=True):
        code = gen_order_code()
    oid = query("INSERT INTO orders (order_code,user_id,total_amount,payment_method,shipping_name,shipping_phone,shipping_address,notes) VALUES (%s,%s,%s,%s,%s,%s,%s,%s)",
                (code, uid, total, d.get('payment_method','cod'), d['shipping_name'], d['shipping_phone'], d['shipping_address'], d.get('notes','')), commit=True)
    for item in cart:
        imgs = json.loads(item['images']) if isinstance(item['images'], str) else (item['images'] or [])
        query("INSERT INTO order_items (order_id,product_id,product_name,product_image,price,quantity) VALUES (%s,%s,%s,%s,%s,%s)",
              (oid, item['product_id'], item['name'], imgs[0] if imgs else '', item['price'], item['quantity']), commit=True)
        query("UPDATE products SET stock=GREATEST(0,stock-%s) WHERE id=%s", (item['quantity'], item['product_id']), commit=True)
    query("DELETE FROM cart WHERE user_id=%s", (uid,), commit=True)
    return jsonify(order_code=code), 201

@app.get('/api/orders')
@jwt_required()
def get_orders():
    uid = get_jwt_identity()
    orders = query("SELECT * FROM orders WHERE user_id=%s ORDER BY created_at DESC", (uid,))
    return jsonify(orders)

@app.get('/api/orders/<code>')
@jwt_required()
def get_order(code):
    uid = get_jwt_identity()
    claims = get_jwt()
    if claims.get('role') == 'admin':
        order = query("SELECT o.*,u.full_name as uname FROM orders o LEFT JOIN users u ON o.user_id=u.id WHERE o.order_code=%s", (code,), one=True)
    else:
        order = query("SELECT * FROM orders WHERE order_code=%s AND user_id=%s", (code, uid), one=True)
    if not order: return jsonify(error='Không tìm thấy'), 404
    items = query("SELECT * FROM order_items WHERE order_id=%s", (order['id'],))
    order['items'] = items
    return jsonify(order)

# ── ADMIN ORDERS ────────────────────────────────
@app.get('/api/admin/orders')
@admin_required()
def admin_orders():
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 20))
    status = request.args.get('status', '')
    where, params = [], []
    if status: where.append('o.status=%s'); params.append(status)
    w = ('WHERE ' + ' AND '.join(where)) if where else ''
    total = query(f"SELECT COUNT(*) as n FROM orders o {w}", params, one=True)['n']
    offset = (page-1)*per_page
    orders = query(f"SELECT o.*,u.full_name as uname FROM orders o LEFT JOIN users u ON o.user_id=u.id {w} ORDER BY o.created_at DESC LIMIT %s OFFSET %s", params+[per_page, offset])
    return jsonify({'orders': orders, 'total': total, 'total_pages': -(-total//per_page)})

@app.put('/api/admin/orders/<code>/status')
@admin_required()
def update_order_status(code):
    d = request.json or {}
    query("UPDATE orders SET status=%s WHERE order_code=%s", (d.get('status'), code), commit=True)
    return jsonify(ok=True)

# ── ADMIN USERS ─────────────────────────────────
@app.get('/api/admin/users')
@admin_required()
def admin_users():
    page = int(request.args.get('page', 1)); per_page = 20
    search = request.args.get('q', '').strip()
    where, params = [], []
    if search: where.append('(username LIKE %s OR email LIKE %s OR full_name LIKE %s)'); params += [f'%{search}%']*3
    w = ('WHERE ' + ' AND '.join(where)) if where else ''
    total = query(f"SELECT COUNT(*) as n FROM users {w}", params, one=True)['n']
    offset = (page-1)*per_page
    users = query(f"SELECT id,username,email,full_name,phone,role,is_active,created_at FROM users {w} ORDER BY created_at DESC LIMIT %s OFFSET %s", params+[per_page, offset])
    return jsonify({'users': users, 'total': total, 'total_pages': -(-total//per_page)})

@app.put('/api/admin/users/<int:uid>/toggle')
@admin_required()
def toggle_user(uid):
    cur = query("SELECT is_active FROM users WHERE id=%s", (uid,), one=True)
    query("UPDATE users SET is_active=%s WHERE id=%s", (0 if cur['is_active'] else 1, uid), commit=True)
    return jsonify(ok=True)

@app.put('/api/admin/users/<int:uid>/role')
@admin_required()
def set_role(uid):
    d = request.json or {}
    query("UPDATE users SET role=%s WHERE id=%s", (d.get('role','user'), uid), commit=True)
    return jsonify(ok=True)

# ── SELL REQUESTS ───────────────────────────────
@app.post('/api/sell-requests')
def create_sell_request():
    d = request.json or {}
    uid = None
    try:
        from flask_jwt_extended import verify_jwt_in_request
        verify_jwt_in_request(optional=True)
        uid = get_jwt_identity()
    except: pass
    if not d.get('product_name') or not d.get('contact_phone'):
        return jsonify(error='Thiếu thông tin'), 400
    query("INSERT INTO sell_requests (user_id,product_name,brand,model_name,condition_desc,expected_price,contact_name,contact_phone,contact_email,images,bank_name,bank_account_number,bank_account_holder) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)",
          (uid, d['product_name'], d.get('brand',''), d.get('model_name',''), d.get('condition_desc',''),
           d.get('expected_price') or None, d.get('contact_name',''), d['contact_phone'],
           d.get('contact_email',''), json.dumps(d.get('images',[])),
           d.get('bank_name',''), d.get('bank_account_number',''), d.get('bank_account_holder','')), commit=True)
    return jsonify(ok=True), 201

@app.get('/api/my-sell-requests')
@jwt_required()
def my_sell_requests():
    uid = get_jwt_identity()
    reqs = query("SELECT * FROM sell_requests WHERE user_id=%s ORDER BY created_at DESC", (uid,))
    for r in reqs:
        if isinstance(r.get('images'), str):
            r['images'] = json.loads(r['images'] or '[]')
    return jsonify(reqs)

@app.get('/api/admin/sell-requests')
@admin_required()
def admin_sell_requests():
    page = int(request.args.get('page', 1)); per_page = 20
    status = request.args.get('status', '')
    where, params = [], []
    if status: where.append('status=%s'); params.append(status)
    w = ('WHERE ' + ' AND '.join(where)) if where else ''
    total = query(f"SELECT COUNT(*) as n FROM sell_requests {w}", params, one=True)['n']
    offset = (page-1)*per_page
    reqs = query(f"SELECT sr.*,u.full_name as uname FROM sell_requests sr LEFT JOIN users u ON sr.user_id=u.id {w} ORDER BY sr.created_at DESC LIMIT %s OFFSET %s", params+[per_page, offset])
    for r in reqs:
        if isinstance(r.get('images'), str):
            r['images'] = json.loads(r['images'] or '[]')
    return jsonify({'requests': reqs, 'total': total, 'total_pages': -(-total//per_page)})

@app.put('/api/admin/sell-requests/<int:rid>')
@admin_required()
def update_sell_request(rid):
    d = request.json or {}
    query("UPDATE sell_requests SET status=%s, admin_note=%s WHERE id=%s",
          (d.get('status'), d.get('admin_note',''), rid), commit=True)
    return jsonify(ok=True)

# ── DASHBOARD ───────────────────────────────────
@app.get('/api/admin/dashboard')
@admin_required()
def dashboard():
    revenue  = query("SELECT COALESCE(SUM(total_amount),0) as v FROM orders WHERE status='delivered'", one=True)['v']
    orders   = query("SELECT COUNT(*) as v FROM orders", one=True)['v']
    pending  = query("SELECT COUNT(*) as v FROM orders WHERE status='pending'", one=True)['v']
    products = query("SELECT COUNT(*) as v FROM products WHERE is_active=1", one=True)['v']
    users    = query("SELECT COUNT(*) as v FROM users WHERE role='user'", one=True)['v']
    p_sells  = query("SELECT COUNT(*) as v FROM sell_requests WHERE status='pending'", one=True)['v']
    recent   = query("SELECT o.*,u.full_name as uname FROM orders o LEFT JOIN users u ON o.user_id=u.id ORDER BY o.created_at DESC LIMIT 7")
    return jsonify({'revenue': float(revenue), 'orders': orders, 'pending_orders': pending,
                    'products': products, 'users': users, 'pending_sells': p_sells, 'recent_orders': recent})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
