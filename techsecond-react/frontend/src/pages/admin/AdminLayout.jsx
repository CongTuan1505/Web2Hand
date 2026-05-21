import { useState, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../utils/api'

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [counts, setCounts] = useState({ pending_orders:0, pending_sells:0 })
  const { user, logout } = useAuth()
  const loc = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/admin/dashboard').then(r => setCounts({ pending_orders:r.data.pending_orders, pending_sells:r.data.pending_sells })).catch(()=>{})
  }, [loc.pathname])

  const isActive = (path) => loc.pathname === path || (path !== '/admin' && loc.pathname.startsWith(path))

  const NAV = [
    { section: 'Overview' },
    { to:'/admin', icon:'fas fa-tachometer-alt', label:'Dashboard' },
    { section: 'Management' },
    { to:'/admin/products', icon:'fas fa-box', label:'Products' },
    { to:'/admin/categories', icon:'fas fa-tags', label:'Categories' },
    { to:'/admin/orders', icon:'fas fa-clipboard-list', label:'Orders', count: counts.pending_orders },
    { to:'/admin/users', icon:'fas fa-users', label:'Users' },
    { to:'/admin/sell-requests', icon:'fas fa-hand-holding-usd', label:'Sell Requests', count: counts.pending_sells },
  ]

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <aside className={`admin-sidebar${collapsed?' collapsed':''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo" style={{display:'flex',alignItems:'center',gap:2}}>
            <span className="logo-2nd">2nd</span><span className="logo-tech">Tech</span>
          </div>
          <span className="brand-label">Admin Panel</span>
        </div>
        <nav className="sidebar-nav">
          {NAV.map((item, i) => item.section
            ? <div key={i} className="nav-sec-label">{item.section}</div>
            : (
              <Link key={item.to} to={item.to} className={`sidebar-link${isActive(item.to)?' active':''}`}>
                <i className={item.icon}/>
                <span>{item.label}</span>
                {item.count > 0 && <span className="count">{item.count}</span>}
              </Link>
            )
          )}
          <div style={{height:1,background:'rgba(255,255,255,.06)',margin:'10px 0'}}/>
          <a href="/" target="_blank" className="sidebar-link"><i className="fas fa-external-link-alt"/><span>View Website</span></a>
          <div className="sidebar-link" style={{color:'rgba(239,68,68,.8)',cursor:'pointer'}} onClick={()=>{logout();navigate('/')}}>
            <i className="fas fa-sign-out-alt"/><span>Logout</span>
          </div>
        </nav>
      </aside>

      {/* Main */}
      <div className={`admin-main${collapsed?' collapsed':''}`}>
        <header className="admin-topbar">
          <div style={{display:'flex',alignItems:'center',gap:14}}>
            <button className="toggle-btn" onClick={()=>setCollapsed(v=>!v)}><i className="fas fa-bars"/></button>
            <div style={{fontSize:'.82rem',color:'var(--text-sub)'}}>
              <Link to="/admin" style={{color:'var(--blue)'}}>Dashboard</Link>
              {loc.pathname !== '/admin' && <> <i className="fas fa-chevron-right" style={{fontSize:'.65rem'}}/> {loc.pathname.split('/').pop()}</>}
            </div>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <div style={{width:32,height:32,borderRadius:'50%',background:'var(--blue)',display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontSize:'.85rem'}}>
              <i className="fas fa-user-shield"/>
            </div>
            <div>
              <div style={{fontSize:'.85rem',fontWeight:600,color:'var(--text)'}}>{user?.full_name||user?.username}</div>
              <div style={{fontSize:'.7rem',color:'var(--text-sub)'}}>Administrator</div>
            </div>
            <span className="badge badge-primary" style={{fontSize:'.7rem'}}>Admin</span>
          </div>
        </header>
        <div className="admin-content">
          <Outlet/>
        </div>
      </div>
    </div>
  )
}
