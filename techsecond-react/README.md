# TechSecond — React + Python Flask + MySQL

## Tech Stack
- **Frontend**: React 18 + Vite + React Router v6
- **Backend**: Python Flask + JWT Authentication
- **Database**: MySQL 8.0
- **Styling**: CSS thuần (không dùng framework UI)

## Cấu trúc dự án
```
techsecond-react/
├── backend/
│   ├── app.py              # Flask API server
│   ├── requirements.txt    # Python dependencies
│   ├── .env               # Config (DB, JWT secret...)
│   ├── database.sql       # Schema + seed data
│   └── uploads/           # File uploads
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── Home.jsx
    │   │   ├── Products.jsx
    │   │   ├── ProductDetail.jsx
    │   │   ├── Cart.jsx
    │   │   ├── Login.jsx / Register.jsx
    │   │   ├── Sell.jsx
    │   │   ├── Profile.jsx / MyOrders.jsx
    │   │   └── admin/
    │   │       ├── AdminLayout.jsx
    │   │       ├── Dashboard.jsx
    │   │       ├── Products.jsx (+ Orders/Users/SellRequests/Categories)
    │   │       └── ProductForm.jsx
    │   ├── components/Layout.jsx
    │   ├── context/
    │   │   ├── AuthContext.jsx
    │   │   └── CartContext.jsx
    │   ├── utils/api.js
    │   ├── App.jsx
    │   └── index.css
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Cài đặt & Chạy

### 1. Cài MySQL và tạo database
```sql
mysql -u root -p < backend/database.sql
```

### 2. Cài VS Code Extensions
- **Python** (Microsoft)
- **ES7+ React/Redux/React-Native snippets**

### 3. Backend — Python Flask
```bash
cd backend

# Tạo virtual environment
python -m venv venv

# Kích hoạt venv
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Cài dependencies
pip install -r requirements.txt

# Sửa file .env cho đúng DB của bạn
# Chạy server
python app.py
```
Backend chạy tại: http://localhost:5000

### 4. Frontend — React + Vite
```bash
cd frontend

# Cài Node.js (https://nodejs.org) nếu chưa có
# Cài dependencies
npm install

# Chạy dev server
npm run dev
```
Frontend chạy tại: http://localhost:5173

### 5. Truy cập
| URL | Mô tả |
|-----|-------|
| http://localhost:5173 | Trang chủ |
| http://localhost:5173/admin | Admin Panel |
| http://localhost:5173/login | Đăng nhập |

## Tài khoản mặc định
| Role | Username | Password |
|------|----------|----------|
| Admin | admin | Admin@123 |

## Tính năng
### Frontend (User)
- Trang chủ, danh sách sản phẩm, chi tiết sản phẩm
- Tìm kiếm autocomplete realtime
- Giỏ hàng + đặt hàng (COD/Chuyển khoản/MoMo)
- Đăng ký / đăng nhập (JWT)
- Hồ sơ cá nhân, lịch sử đơn hàng
- Gửi yêu cầu bán thiết bị

### Admin Panel
- Dashboard thống kê doanh thu
- CRUD sản phẩm với upload ảnh
- Quản lý đơn hàng + cập nhật trạng thái
- Quản lý người dùng (khóa/mở/cấp quyền)
- Duyệt yêu cầu bán hàng
- Quản lý danh mục
