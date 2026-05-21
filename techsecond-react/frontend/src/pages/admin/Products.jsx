// admin/Products.jsx
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api, { firstImage } from '../../utils/api'
import toast from 'react-hot-toast'

const COND = { like_new:{l:'Like New',c:'badge-success'}, good:{l:'Good',c:'badge-primary'}, fair:{l:'Fair',c:'badge-warning'}, acceptable:{l:'Acceptable',c:'badge-secondary'} }
const fmt = n => new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(n)

export function AdminProducts() {
  const [data, setData] = useState({ products:[], total:0, total_pages:1 })
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.get(`/admin/products?page=${page}&per_page=20&q=${encodeURIComponent(search)}`)
      .then(r=>setData(r.data)).catch(()=>{}).finally(()=>setLoading(false))
  }

  useEffect(load, [page])

  const toggleActive = async (p) => {
    try {
      await api.put(`/admin/products/${p.id}`, { ...p, is_active: !p.is_active })
      toast.success('Updated successfully!'); load()
    } catch { toast.error('Error') }
  }

  return (<>
    <div className="page-header">
      <div><h1 className="page-title"><i className="fas fa-box"/> Products</h1>
        <p style={{fontSize:'.83rem',color:'var(--text-sub)',marginTop:4}}>{data.total} products</p></div>
      <Link to="/admin/products/add" className="btn btn-primary"><i className="fas fa-plus"/> Add Product</Link>
    </div>
    <div className="admin-card" style={{marginBottom:16}}>
      <div style={{padding:'14px 18px',display:'flex',gap:10,flexWrap:'wrap'}}>
        <div style={{position:'relative',flex:1}}>
          <i className="fas fa-search" style={{position:'absolute',left:12,top:'50%',transform:'translateY(-50%)',color:'var(--gray-400)'}}/>
          <input className="admin-input" style={{paddingLeft:36,minWidth:220}} placeholder="Search products..." value={search}
            onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&(setPage(1),load())}/>
        </div>
        <button className="btn btn-primary btn-sm" onClick={()=>{setPage(1);load()}}><i className="fas fa-search"/> Search</button>
      </div>
    </div>
    <div className="admin-card">
      <div style={{overflowX:'auto'}}>
        <table className="admin-table">
          <thead><tr><th>Image</th><th>Product Name</th><th>Category</th><th>Price</th><th>Condition</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={8} style={{textAlign:'center',padding:40}}><div className="spinner" style={{margin:'0 auto'}}/></td></tr>
            : data.products.length===0 ? <tr><td colSpan={8} style={{textAlign:'center',padding:40,color:'var(--text-sub)'}}>No products found</td></tr>
            : data.products.map(p => {
              const cond = COND[p.condition_grade]||{l:'',c:'badge-secondary'}
              return (
                <tr key={p.id} style={{opacity:p.is_active?1:.55}}>
                  <td><img src={firstImage(p.images)} className="product-thumb" onError={e=>e.target.src='/no-image.jpg'} alt=""/></td>
                  <td>
                    <strong>{p.name}</strong>
                    {p.brand&&<><br/><small style={{color:'var(--text-sub)'}}>{p.brand} {p.model_name||''}</small></>}
                    {p.is_featured?<span className="badge badge-warning" style={{marginLeft:4,fontSize:'.65rem'}}>Hot</span>:null}
                  </td>
                  <td>{p.cat_name||'-'}</td>
                  <td className="text-price">{fmt(p.price)}</td>
                  <td><span className={`badge ${cond.c}`}>{cond.l}</span></td>
                  <td><span style={{fontWeight:700,color:p.stock===0?'var(--red)':p.stock<=3?'var(--accent)':'var(--green)'}}>{p.stock}</span></td>
                  <td><span className={`badge ${p.is_active?'badge-success':'badge-danger'}`}>{p.is_active?'Active':'Hidden'}</span></td>
                  <td>
                    <div className="action-btns">
                      <Link to={`/admin/products/edit/${p.id}`} className="btn-icon edit" title="Edit"><i className="fas fa-edit"/></Link>
                      <button className="btn-icon tog" title={p.is_active?'Hide':'Show'} onClick={()=>toggleActive(p)}><i className={`fas fa-eye${p.is_active?'-slash':''}`}/></button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {data.total_pages>1 && (
        <div style={{display:'flex',justifyContent:'center',gap:5,padding:16,borderTop:'1px solid var(--gray-200)'}}>
          {Array.from({length:data.total_pages},(_,i)=>i+1).map(p=>(
            <button key={p} className={`page-btn${p===page?' active':''}`} onClick={()=>setPage(p)}>{p}</button>
          ))}
        </div>
      )}
    </div>
  </>)
}

export function AdminOrders() {
  const [data, setData] = useState({ orders:[], total:0, total_pages:1 })
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)

  const STATUS_LIST = { pending:'Pending', confirmed:'Confirmed', shipping:'Shipping', delivered:'Delivered', cancelled:'Cancelled', returned:'Returned' }
  const STATUS_BADGE = { pending:'badge-warning', confirmed:'badge-info', shipping:'badge-primary', delivered:'badge-success', cancelled:'badge-danger', returned:'badge-secondary' }

  useEffect(() => {
    setLoading(true)
    api.get(`/admin/orders?page=${page}&per_page=20${status?`&status=${status}`:''}`)
      .then(r=>setData(r.data)).catch(()=>{}).finally(()=>setLoading(false))
  }, [page, status])

  const updateStatus = async (code, s) => {
    try { await api.put(`/admin/orders/${code}/status`, { status:s }); toast.success('Updated successfully!') }
    catch { toast.error('Error') }
  }

  return (<>
    <div className="page-header">
      <div><h1 className="page-title"><i className="fas fa-clipboard-list"/> Orders</h1></div>
    </div>
    <div className="filter-tabs">
      <button className={`filter-tab${!status?' active':''}`} onClick={()=>{setStatus('');setPage(1)}}>All</button>
      {Object.entries(STATUS_LIST).map(([k,v])=>(
        <button key={k} className={`filter-tab${status===k?' active':''}`} onClick={()=>{setStatus(k);setPage(1)}}>{v}</button>
      ))}
    </div>
    <div className="admin-card">
      <div style={{overflowX:'auto'}}>
        <table className="admin-table">
          <thead><tr><th>Order Code</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th><th>Date</th><th>Update</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={7} style={{textAlign:'center',padding:40}}><div className="spinner" style={{margin:'0 auto'}}/></td></tr>
            : data.orders.map(o=>(
              <tr key={o.id}>
                <td><span style={{fontFamily:"'Lexend',sans-serif",fontWeight:700,color:'var(--blue)'}}>{o.order_code}</span></td>
                <td><strong>{o.shipping_name}</strong><br/><small>{o.shipping_phone}</small></td>
                <td className="text-price">{new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(o.total_amount)}</td>
                <td><span className="badge badge-secondary">{{cod:'COD',bank_transfer:'Bank Transfer',momo:'MoMo'}[o.payment_method]||'COD'}</span></td>
                <td><span className={`badge ${STATUS_BADGE[o.status]||'badge-secondary'}`}>{STATUS_LIST[o.status]||o.status}</span></td>
                <td style={{fontSize:'.8rem',color:'var(--text-sub)'}}>{new Date(o.created_at).toLocaleDateString('vi-VN')}</td>
                <td>
                  <select className="admin-select" style={{width:'auto',padding:'5px 8px',fontSize:'.8rem'}} defaultValue={o.status}
                    onChange={e=>updateStatus(o.order_code,e.target.value)}>
                    {Object.entries(STATUS_LIST).map(([k,v])=><option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </>)
}

export function AdminUsers() {
  const [data, setData] = useState({ users:[], total:0 })
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.get(`/admin/users?q=${encodeURIComponent(search)}`).then(r=>setData(r.data)).catch(()=>{}).finally(()=>setLoading(false))
  }

  useEffect(load, [])

  const toggle = async (u) => {
    try { await api.put(`/admin/users/${u.id}/toggle`); toast.success('Updated successfully!'); load() }
    catch { toast.error('Error') }
  }

  const setRole = async (u, role) => {
    try { await api.put(`/admin/users/${u.id}/role`, { role }); toast.success('Role updated successfully!'); load() }
    catch { toast.error('Error') }
  }

  return (<>
    <div className="page-header">
      <div><h1 className="page-title"><i className="fas fa-users"/> Users</h1>
        <p style={{fontSize:'.83rem',color:'var(--text-sub)',marginTop:4}}>{data.total} accounts</p></div>
    </div>
    <div style={{marginBottom:16,display:'flex',gap:10}}>
      <div style={{position:'relative',flex:1}}>
        <i className="fas fa-search" style={{position:'absolute',left:12,top:'50%',transform:'translateY(-50%)',color:'var(--gray-400)'}}/>
        <input className="admin-input" style={{paddingLeft:36}} placeholder="Search username, email, name..." value={search}
          onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&load()}/>
      </div>
      <button className="btn btn-primary btn-sm" onClick={load}><i className="fas fa-search"/> Search</button>
    </div>
    <div className="admin-card">
      <div style={{overflowX:'auto'}}>
        <table className="admin-table">
          <thead><tr><th>#</th><th>User Info</th><th>Email</th><th>Role</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={7} style={{textAlign:'center',padding:40}}><div className="spinner" style={{margin:'0 auto'}}/></td></tr>
            : data.users?.map(u=>(
              <tr key={u.id} style={{opacity:u.is_active?1:.55}}>
                <td style={{color:'var(--text-sub)'}}>{u.id}</td>
                <td>
                  <div style={{display:'flex',alignItems:'center',gap:10}}>
                    <div style={{width:34,height:34,borderRadius:'50%',background:'var(--blue)',display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontSize:'.8rem',flexShrink:0}}><i className="fas fa-user"/></div>
                    <div><strong>{u.full_name||u.username}</strong><br/><small style={{color:'var(--text-sub)'}}>@{u.username}</small></div>
                  </div>
                </td>
                <td style={{fontSize:'.85rem'}}>{u.email}</td>
                <td><span className={`badge ${u.role==='admin'?'badge-danger':'badge-primary'}`}>{u.role==='admin'?'Admin':'User'}</span></td>
                <td><span className={`badge ${u.is_active?'badge-success':'badge-danger'}`}>{u.is_active?'Active':'Locked'}</span></td>
                <td style={{fontSize:'.8rem',color:'var(--text-sub)'}}>{new Date(u.created_at).toLocaleDateString('vi-VN')}</td>
                <td>
                  <div className="action-btns">
                    <button className={`btn-icon ${u.is_active?'del':'view'}`} onClick={()=>toggle(u)} title={u.is_active?'Lock':'Unlock'}>
                      <i className={`fas fa-${u.is_active?'lock':'unlock'}`}/>
                    </button>
                    {u.role!=='admin' ? (
                      <button className="btn-icon tog" onClick={()=>setRole(u,'admin')} title="Grant Admin"><i className="fas fa-user-shield"/></button>
                    ) : (
                      <button className="btn-icon edit" onClick={()=>setRole(u,'user')} title="Downgrade Role"><i className="fas fa-user"/></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </>)
}

export function AdminSellRequests() {
  const [data, setData] = useState({ requests:[], total:0 })
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [note, setNote] = useState('')
  const [newStatus, setNewStatus] = useState('')

  const STATUS_LIST = { pending:'Pending', reviewing:'Reviewing', approved:'Approved', rejected:'Rejected' }
  const STATUS_BADGE = { pending:'badge-warning', reviewing:'badge-info', approved:'badge-success', rejected:'badge-danger' }

  const load = () => {
    setLoading(true)
    api.get(`/admin/sell-requests${status?`?status=${status}`:''}`).then(r=>setData(r.data)).catch(()=>{}).finally(()=>setLoading(false))
  }

  useEffect(load, [status])

  const openModal = (r) => { setModal(r); setNote(r.admin_note||''); setNewStatus(r.status) }

  const handleUpdate = async () => {
    try {
      await api.put(`/admin/sell-requests/${modal.id}`, { status:newStatus, admin_note:note })
      toast.success('Updated successfully!'); setModal(null); load()
    } catch { toast.error('Error') }
  }

  return (<>
    <div className="page-header"><h1 className="page-title"><i className="fas fa-hand-holding-usd"/> Sell Requests</h1></div>
    <div className="filter-tabs">
      <button className={`filter-tab${!status?' active':''}`} onClick={()=>setStatus('')}>All</button>
      {Object.entries(STATUS_LIST).map(([k,v])=><button key={k} className={`filter-tab${status===k?' active':''}`} onClick={()=>setStatus(k)}>{v}</button>)}
    </div>
    <div className="admin-card">
      <div style={{overflowX:'auto'}}>
        <table className="admin-table">
          <thead><tr><th>#</th><th>Product</th><th>Contact</th><th>Expected Price</th><th>Status</th><th>Submitted</th><th>Action</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={7} style={{textAlign:'center',padding:40}}><div className="spinner" style={{margin:'0 auto'}}/></td></tr>
            : data.requests?.map(r=>(
              <tr key={r.id}>
                <td style={{color:'var(--text-sub)'}}>#{r.id}</td>
                <td>
                  <strong>{r.product_name}</strong>
                  {r.brand&&<><br/><small style={{color:'var(--text-sub)'}}>{r.brand} {r.model_name||''}</small></>}
                </td>
                <td><strong>{r.contact_name}</strong><br/><small>{r.contact_phone}</small></td>
                <td className="text-price">{r.expected_price ? new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(r.expected_price) : <span style={{color:'var(--text-sub)',fontWeight:400}}>Negotiable</span>}</td>
                <td><span className={`badge ${STATUS_BADGE[r.status]||'badge-secondary'}`}>{STATUS_LIST[r.status]||r.status}</span></td>
                <td style={{fontSize:'.8rem',color:'var(--text-sub)'}}>{new Date(r.created_at).toLocaleDateString('vi-VN')}</td>
                <td><button className="btn-icon view" onClick={()=>openModal(r)} title="Process"><i className="fas fa-cog"/></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    {/* Modal */}
    {modal && (
      <div className="modal-overlay show" onClick={e=>e.target.classList.contains('modal-overlay')&&setModal(null)}>
        <div className="modal-box">
          <div className="modal-header">
            <h4><i className="fas fa-cog" style={{marginRight:8}}/>Process request #{modal.id}</h4>
            <button style={{fontSize:'1.2rem',color:'var(--gray-400)',cursor:'pointer'}} onClick={()=>setModal(null)}>×</button>
          </div>
          <div className="modal-body">
            <div style={{marginBottom:14}}>
              <label className="form-label" style={{fontSize:'.8rem'}}>Status</label>
              <select className="admin-select" value={newStatus} onChange={e=>setNewStatus(e.target.value)}>
                {Object.entries(STATUS_LIST).map(([k,v])=><option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label" style={{fontSize:'.8rem'}}>Notes / Reason</label>
              <textarea className="admin-input" rows={3} style={{resize:'vertical',padding:'8px 12px'}} value={note} onChange={e=>setNote(e.target.value)} placeholder="Enter notes..."/>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary btn-sm" onClick={()=>setModal(null)}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={handleUpdate}><i className="fas fa-save"/> Update</button>
          </div>
        </div>
      </div>
    )}
  </>)
}

export function AdminCategories() {
  const [cats, setCats] = useState([])
  const [form, setForm] = useState({ name:'', icon:'fas fa-box', sort_order:0 })
  const [loading, setLoading] = useState(true)

  const load = () => {
    api.get('/categories').then(r=>setCats(r.data)).catch(()=>{}).finally(()=>setLoading(false))
  }

  useEffect(load, [])

  const handleAdd = async e => {
    e.preventDefault()
    try { await api.post('/admin/categories', form); toast.success('Category added successfully!'); setForm({name:'',icon:'fas fa-box',sort_order:0}); load() }
    catch(e) { toast.error(e.response?.data?.error||'Failed to add category') }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this category?')) return
    try { await api.delete(`/admin/categories/${id}`); toast.success('Deleted!'); load() }
    catch { toast.error('Delete failed') }
  }

  return (<>
    <div className="page-header"><h1 className="page-title"><i className="fas fa-tags"/> Product Categories</h1></div>
    <div style={{display:'grid',gridTemplateColumns:'340px 1fr',gap:20,alignItems:'start'}}>
      <div className="admin-card">
        <div className="admin-card-header"><h3>Add New Category</h3></div>
        <div style={{padding:18}}>
          <form onSubmit={handleAdd}>
            <div style={{marginBottom:14}}>
              <label className="form-label" style={{fontSize:'.8rem'}}>Category Name <span style={{color:'var(--red)'}}>*</span></label>
              <input className="admin-input" placeholder="e.g. Smartphone" required value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))}/>
            </div>
            <div style={{marginBottom:14}}>
              <label className="form-label" style={{fontSize:'.8rem'}}>Icon (FontAwesome)</label>
              <input className="admin-input" placeholder="fas fa-mobile-alt" value={form.icon} onChange={e=>setForm(p=>({...p,icon:e.target.value}))}/>
              <small style={{fontSize:'.75rem',color:'var(--text-sub)',marginTop:4,display:'block'}}>
                Browse icons: <a href="https://fontawesome.com/icons" target="_blank" style={{color:'var(--blue)'}}>fontawesome.com</a>
              </small>
            </div>
            <div style={{marginBottom:14}}>
              <label className="form-label" style={{fontSize:'.8rem'}}>Sort Order</label>
              <input className="admin-input" type="number" min={0} value={form.sort_order} onChange={e=>setForm(p=>({...p,sort_order:+e.target.value}))}/>
            </div>
            <button type="submit" className="btn btn-primary w-full"><i className="fas fa-plus"/> Add Category</button>
          </form>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card-header"><h3>Category List ({cats.length})</h3></div>
        <div style={{overflowX:'auto'}}>
          <table className="admin-table">
            <thead><tr><th>#</th><th>Icon</th><th>Name</th><th>Slug</th><th>Actions</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={5} style={{textAlign:'center',padding:40}}><div className="spinner" style={{margin:'0 auto'}}/></td></tr>
              : cats.map(c=>(
                <tr key={c.id}>
                  <td style={{color:'var(--text-sub)'}}>{c.id}</td>
                  <td><i className={c.icon} style={{fontSize:'1.2rem',color:'var(--blue)'}}/></td>
                  <td><strong>{c.name}</strong></td>
                  <td><code style={{fontSize:'.78rem',background:'var(--gray-100)',padding:'2px 6px',borderRadius:4}}>{c.slug}</code></td>
                  <td>
                    <button className="btn-icon del" title="Delete" onClick={()=>handleDelete(c.id)}><i className="fas fa-trash"/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </>)
}

export default AdminProducts
