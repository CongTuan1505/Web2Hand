// pages/Profile.jsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageLayout } from '../components/Layout'
import api from '../utils/api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

function UserSidebar({ active }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <aside className="user-sidebar">
      <div className="user-avatar">
        <div className="avatar-circle"><i className="fas fa-user"/></div>
        <p className="user-name">{user?.full_name || user?.username}</p>
        <p className="user-email">{user?.email}</p>
      </div>
      {[['profile','/profile','fas fa-user','Profile'],['orders','/my-orders','fas fa-clipboard-list','Orders'],['sell-requests','/my-sell-requests','fas fa-hand-holding-usd','Sell Requests']].map(([key,to,ic,label])=>(
        <Link key={key} to={to} className={`user-nav-link${active===key?' active':''}`}>
          <i className={ic}/> {label}
        </Link>
      ))}
      <div className="user-nav-link" style={{color:'var(--red)',cursor:'pointer'}} onClick={()=>{logout();navigate('/')}}>
        <i className="fas fa-sign-out-alt"/> Logout
      </div>
    </aside>
  )
}

export function Profile() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState({ full_name:user?.full_name||'', phone:user?.phone||'', address:user?.address||'' })
  const [pwForm, setPwForm] = useState({ current_password:'', new_password:'', confirm_password:'' })
  const [saving, setSaving] = useState(false)

  const handleProfile = async e => {
    e.preventDefault(); setSaving(true)
    try {
      await api.put('/auth/profile', form)
      updateUser(form)
      toast.success('Profile updated successfully!')
    } catch { toast.error('Update failed') }
    finally { setSaving(false) }
  }

  const handlePassword = async e => {
    e.preventDefault()
    if (pwForm.new_password !== pwForm.confirm_password) { toast.error("Password confirmation doesn't match!"); return }
    setSaving(true)
    try {
      await api.put('/auth/change-password', pwForm)
      toast.success('Password changed successfully!')
      setPwForm({ current_password:'', new_password:'', confirm_password:'' })
    } catch(e) { toast.error(e.response?.data?.error||'Password change failed') }
    finally { setSaving(false) }
  }

  return (
    <PageLayout>
      <div className="container">
        <div className="user-layout">
          <UserSidebar active="profile"/>
          <div className="user-card">
            <div className="user-card-header"><h3><i className="fas fa-user" style={{color:'var(--blue)',marginRight:8}}/>Personal Profile</h3></div>
            <div className="user-card-body">
              <form onSubmit={handleProfile}>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Full Name</label>
                    <div className="input-wrap"><i className="input-icon fas fa-user"/>
                      <input className="form-control" value={form.full_name} onChange={e=>setForm(p=>({...p,full_name:e.target.value}))} placeholder="John Doe"/></div></div>
                  <div className="form-group"><label className="form-label">Phone Number</label>
                    <div className="input-wrap"><i className="input-icon fas fa-phone"/>
                      <input className="form-control" value={form.phone} onChange={e=>setForm(p=>({...p,phone:e.target.value}))} placeholder="0987654321"/></div></div>
                </div>
                <div className="form-group"><label className="form-label">Address</label>
                  <div className="input-wrap"><i className="input-icon fas fa-map-marker-alt"/>
                    <input className="form-control" value={form.address} onChange={e=>setForm(p=>({...p,address:e.target.value}))} placeholder="Your address"/></div></div>
                <button type="submit" className="btn btn-primary" disabled={saving}><i className="fas fa-save"/> Save Changes</button>
              </form>

              <div style={{marginTop:28,paddingTop:24,borderTop:'1px solid var(--gray-200)'}}>
                <h4 style={{fontFamily:"'Lexend',sans-serif",fontWeight:700,marginBottom:16}}>Change Password</h4>
                <form onSubmit={handlePassword}>
                  <div className="form-group"><label className="form-label">Current Password</label>
                    <div className="input-wrap"><i className="input-icon fas fa-lock"/>
                      <input className="form-control" type="password" value={pwForm.current_password} onChange={e=>setPwForm(p=>({...p,current_password:e.target.value}))} placeholder="Current password"/></div></div>
                  <div className="form-row-2">
                    <div className="form-group"><label className="form-label">New Password</label>
                      <div className="input-wrap"><i className="input-icon fas fa-lock"/>
                        <input className="form-control" type="password" value={pwForm.new_password} onChange={e=>setPwForm(p=>({...p,new_password:e.target.value}))} placeholder="Minimum 6 characters"/></div></div>
                    <div className="form-group"><label className="form-label">Confirm New Password</label>
                      <div className="input-wrap"><i className="input-icon fas fa-lock"/>
                        <input className="form-control" type="password" value={pwForm.confirm_password} onChange={e=>setPwForm(p=>({...p,confirm_password:e.target.value}))} placeholder="Re-enter"/></div></div>
                  </div>
                  <button type="submit" className="btn btn-outline" disabled={saving}><i className="fas fa-key"/> Change Password</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}

export function MyOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const { formatPrice } = { formatPrice: n => new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(n) }

  useState(() => {
    api.get('/orders').then(r=>setOrders(r.data)).catch(()=>{}).finally(()=>setLoading(false))
  }, [])

  const STATUS = { pending:{l:'Pending',c:'badge-warning'}, confirmed:{l:'Confirmed',c:'badge-info'}, shipping:{l:'Shipping',c:'badge-primary'}, delivered:{l:'Delivered',c:'badge-success'}, cancelled:{l:'Cancelled',c:'badge-danger'}, returned:{l:'Returned',c:'badge-secondary'} }

  return (
    <PageLayout>
      <div className="container">
        <div className="user-layout">
          <UserSidebar active="orders"/>
          <div className="user-card">
            <div className="user-card-header"><h3><i className="fas fa-clipboard-list" style={{color:'var(--blue)',marginRight:8}}/>My Orders</h3></div>
            <div className="user-card-body">
              {loading ? <div className="loading-wrap"><div className="spinner"/></div>
               : orders.length === 0 ? (
                <div className="empty-state">
                  <i className="fas fa-clipboard-list"/>
                  <h3>No orders yet</h3>
                  <p>Go shopping and come back here to track</p>
                  <Link to="/products" className="btn btn-primary"><i className="fas fa-shopping-bag"/> Shop Now</Link>
                </div>
               ) : orders.map(o => {
                const st = STATUS[o.status] || { l:o.status, c:'badge-secondary' }
                return (
                  <div key={o.id} className="order-row">
                    <div style={{flex:1}}>
                      <div className="order-code">{o.order_code}</div>
                      <div style={{fontSize:'.78rem',color:'var(--text-sub)',marginTop:3}}>{new Date(o.created_at).toLocaleDateString('vi-VN')}</div>
                    </div>
                    <span className={`badge ${st.c}`}>{st.l}</span>
                    <span className="order-amount">{new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(o.total_amount)}</span>
                  </div>
                )
               })}
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}

export function OrderSuccess() {
  const [order, setOrder] = useState(null)
  const code = new URLSearchParams(window.location.search).get('code')

  useState(() => {
    if (code) api.get(`/orders/${code}`).then(r=>setOrder(r.data)).catch(()=>{})
  }, [code])

  return (
    <PageLayout>
      <div className="container" style={{padding:'50px 20px',maxWidth:680,margin:'0 auto'}}>
        <div style={{background:'#fff',borderRadius:'var(--radius-lg)',padding:40,textAlign:'center',boxShadow:'var(--shadow-lg)',border:'1px solid var(--gray-200)'}}>
          <div style={{width:72,height:72,background:'var(--green)',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 16px',fontSize:'2rem',color:'#fff'}}>
            <i className="fas fa-check"/>
          </div>
          <h2 style={{fontFamily:"'Lexend',sans-serif",fontWeight:900,marginBottom:8}}>Order Placed Successfully!</h2>
          <p style={{color:'var(--text-sub)'}}>Order Code: <strong style={{color:'var(--blue)',fontSize:'1.1rem'}}>{code}</strong></p>
          <p style={{fontSize:'.88rem',color:'var(--text-sub)',marginTop:8}}>We will contact you to confirm your order within 30 minutes.</p>
          {order && (
            <div style={{background:'var(--gray-50)',borderRadius:'var(--radius)',padding:16,margin:'20px 0',textAlign:'left'}}>
              {order.items?.map(i=>(
                <div key={i.id} style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:'1px solid var(--gray-200)',fontSize:'.88rem'}}>
                  <span>{i.product_name.substring(0,40)}... ×{i.quantity}</span>
                  <span style={{fontWeight:700,color:'var(--red)'}}>{new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(i.price*i.quantity)}</span>
                </div>
              ))}
              <div style={{display:'flex',justifyContent:'space-between',paddingTop:10,fontWeight:800}}>
                <span>Total</span>
                <span style={{color:'var(--red)',fontSize:'1.1rem'}}>{new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(order.total_amount)}</span>
              </div>
            </div>
          )}
          <div style={{display:'flex',gap:12,justifyContent:'center',flexWrap:'wrap'}}>
            <Link to="/my-orders" className="btn btn-primary"><i className="fas fa-clipboard-list"/> View Orders</Link>
            <Link to="/" className="btn btn-secondary">Back to Home</Link>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}

export default Profile
