import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import api, { formatPrice, firstImage } from '../utils/api'
import Chatbot from './Chatbot'

export function Topbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="topbar">
      <div className="container">
        <div className="topbar-inner">
          <div className="topbar-left">
            <span><i className="fas fa-phone-alt"/>&nbsp; Buy: <strong>0795 507 777</strong></span>
            <span><i className="fas fa-phone-alt"/>&nbsp; Sell: <strong>0703 725 999</strong></span>
            <span style={{display:'flex'}}><i className="fas fa-envelope"/>&nbsp; info@techsecond.vn</span>
          </div>
          <div className="topbar-right">
            {user ? (<>
              {user.role === 'admin' && <Link to="/admin" className="topbar-link"><i className="fas fa-cog"/> Admin</Link>}
              <Link to="/profile" className="topbar-link"><i className="fas fa-user-circle"/> {user.full_name || user.username}</Link>
              <button className="topbar-link" onClick={() => { logout(); navigate('/') }}>
                <i className="fas fa-sign-out-alt"/> Sign Out
              </button>
            </>) : (<>
              <Link to="/login" className="topbar-link"><i className="fas fa-sign-in-alt"/> Sign In</Link>
              <Link to="/register" className="topbar-link"><i className="fas fa-user-plus"/> Sign Up</Link>
            </>)}
          </div>
        </div>
      </div>
    </div>
  )
}

export function Header({ categories = [] }) {
  const [query, setQuery]           = useState('')
  const [results, setResults]       = useState([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [catOpen, setCatOpen]       = useState(false)
  const { count }  = useCart()
  const { user }   = useAuth()
  const navigate   = useNavigate()
  const dropRef    = useRef()
  const timer      = useRef()

  useEffect(() => {
    const click = e => { if (!dropRef.current?.contains(e.target)) setShowDropdown(false) }
    document.addEventListener('mousedown', click)
    return () => document.removeEventListener('mousedown', click)
  }, [])

  const handleSearch = async v => {
    setQuery(v)
    clearTimeout(timer.current)
    if (v.length < 2) { setShowDropdown(false); return }
    timer.current = setTimeout(async () => {
      try {
        const { data } = await api.get(`/search?q=${encodeURIComponent(v)}`)
        setResults(data); setShowDropdown(true)
      } catch { setShowDropdown(false) }
    }, 280)
  }

  const goSearch = () => {
    if (query.trim()) navigate(`/products?q=${encodeURIComponent(query.trim())}`)
    setShowDropdown(false)
  }

  return (
    <header className="main-header">
      <div className="container">
        <div className="header-inner">
          <Link to="/" className="logo-wrap" style={{ textDecoration: 'none' }}>
            <span className="logo-2nd">2nd</span><span className="logo-tech">Tech</span>
          </Link>

          <div className="search-box" ref={dropRef}>
            <div style={{ position: 'relative', flex: 1 }}>
              <i className="fas fa-search search-icon-pos"/>
              <input className="search-input" placeholder="Search iPhone, MacBook, Samsung..."
                value={query} onChange={e => handleSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && goSearch()} />
              {showDropdown && results.length > 0 && (
                <div className="search-dropdown">
                  {results.map(p => (
                    <Link key={p.id} to={`/products/${p.slug}`} className="search-result-item"
                      onClick={() => setShowDropdown(false)}>
                      <img src={firstImage(p.images)} alt={p.name} onError={e => e.target.src = '/no-image.jpg'}/>
                      <div>
                        <strong style={{ fontSize: '.88rem', display: 'block' }}>{p.name}</strong>
                        <span style={{ fontSize: '.8rem', color: 'var(--blue)', fontWeight: 700 }}>{formatPrice(p.price)}</span>
                      </div>
                    </Link>
                  ))}
                  <div className="search-result-item" onClick={goSearch}
                    style={{ justifyContent: 'center', color: 'var(--blue)', fontWeight: 700, cursor:'pointer' }}>
                    <i className="fas fa-search" style={{ marginRight: 8 }}/> View all results
                  </div>
                </div>
              )}
            </div>
            <button className="search-btn" onClick={goSearch}>
              <i className="fas fa-search"/>
            </button>
          </div>

          <div className="header-actions">
            {user && <Link to="/profile" className="action-btn"><i className="fas fa-user-circle"/><span>Account</span></Link>}
            <Link to="/cart" className="action-btn">
              <div style={{ position: 'relative' }}>
                <i className="fas fa-shopping-cart" style={{ fontSize: '1.15rem' }}/>
                {count > 0 && <span className="cart-badge">{count}</span>}
              </div>
              <span>Cart</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="main-nav">
        <div className="container">
          <div className="nav-inner">
            <div className="cat-dropdown-wrap"
              onMouseEnter={() => setCatOpen(true)}
              onMouseLeave={() => setCatOpen(false)}>
              <button className="cat-btn">
                <i className="fas fa-th-large"/>
                <span>All Categories</span>
                <i className="fas fa-chevron-down" style={{ marginLeft: 'auto', fontSize: '.7rem' }}/>
              </button>
              {catOpen && (
                <div className="cat-dropdown">
                  {categories.map(c => (
                    <Link key={c.id} to={`/products?category=${c.slug}`} className="cat-item"
                      onClick={() => setCatOpen(false)}>
                      <i className={c.icon}/> {c.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <div className="nav-links">
              <NavItem to="/"          label="Home"      icon="fas fa-home"/>
              <NavItem to="/products"  label="Products"  icon="fas fa-box"/>
              <NavItem to="/sell"      label="Sell"      icon="fas fa-hand-holding-usd"/>
              {user && <NavItem to="/my-orders" label="My Orders" icon="fas fa-clipboard-list"/>}
              <a href="tel:0795507777" className="nav-link nav-phone">
                <i className="fas fa-headset"/><span>Support: 0795 507 777</span>
              </a>
            </div>
          </div>
        </div>
      </nav>
    </header>
  )
}

function NavItem({ to, label, icon }) {
  const loc    = useLocation()
  const active = loc.pathname === to || (to !== '/' && loc.pathname.startsWith(to))
  return (
    <Link to={to} className={`nav-link${active ? ' active' : ''}`}>
      <i className={icon}/><span>{label}</span>
    </Link>
  )
}

export function Footer({ categories = [] }) {
  return (
    <footer className="main-footer">
      <div className="footer-top">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="logo-wrap" style={{ marginBottom: 14, width: 'fit-content' }}>
                <span className="logo-2nd">2nd</span><span className="logo-tech">Tech</span>
              </div>
              <p style={{ color: 'rgba(255,255,255,.65)', fontStyle: 'italic', fontSize: '.9rem', marginBottom: 18 }}>
                "From those who are done, to those who need it"
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  ['fas fa-phone-alt', 'Buy: 0795 507 777'],
                  ['fas fa-phone-alt', 'Sell: 0703 725 999'],
                  ['fas fa-envelope',  'info@techsecond.vn'],
                ].map(([ic, txt]) => (
                  <div key={txt} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '.85rem', color: 'rgba(255,255,255,.7)' }}>
                    <i className={ic} style={{ color: 'var(--cyan)', width: 16 }}/> {txt}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="footer-col-title">Categories</h4>
              <div className="footer-links">
                {categories.map(c => (
                  <Link key={c.id} to={`/products?category=${c.slug}`}>
                    <i className={c.icon}/> {c.name}
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <h4 className="footer-col-title">Support</h4>
              <div className="footer-links">
                {['Warranty Policy', 'Return Policy', 'How to Order', 'FAQ', 'Contact Us'].map(t => (
                  <a key={t} href="#">{t}</a>
                ))}
              </div>
            </div>

            <div>
              <h4 className="footer-col-title">Our Stores</h4>
              {[
                ['Store 1', '6/2 Nguyen Binh Khiem, Go Vap, HCMC'],
                ['Store 2', '186 Doc Lap, Tan Phu, HCMC'],
                ['Store 3', '437 Le Van Viet, District 9, HCMC'],
                ['Store 4', '199 Nguyen Tri Phuong, District 5, HCMC'],
              ].map(([k, v]) => (
                <div key={k} style={{ fontSize: '.82rem', color: 'rgba(255,255,255,.65)', marginBottom: 7, lineHeight: 1.4 }}>
                  <strong style={{ color: 'var(--cyan)' }}>{k}:</strong> {v}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container">
          © {new Date().getFullYear()} TechSecond — Buy &amp; Sell Used Tech. All rights reserved.
        </div>
      </div>
    </footer>
  )
}

export function FloatingBtns() {
  return (
    <div className="floating-btns">
      <a href="tel:0795507777" className="float-btn float-phone" title="Call Us"><i className="fas fa-phone"/></a>
      <a href="#" className="float-btn float-zalo" title="Zalo"><i className="fas fa-comments"/></a>
    </div>
  )
}

export function Breadcrumb({ items = [] }) {
  return (
    <div className="breadcrumb-bar">
      <div className="container">
        <div className="breadcrumb">
          <Link to="/">Home</Link>
          {items.map((item, i) => (
            <span key={i} style={{ display: 'contents' }}>
              <i className="fas fa-chevron-right" style={{ fontSize: '.7rem' }}/>
              {item.href ? <Link to={item.href}>{item.label}</Link> : <span>{item.label}</span>}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export function PageLayout({ children }) {
  const [categories, setCategories] = useState([])
  useEffect(() => {
    api.get('/categories').then(r => setCategories(r.data)).catch(() => {})
  }, [])
  return (
    <>
      <Topbar />
      <Header categories={categories} />
      {children}
      <Footer categories={categories} />
      <Chatbot />
    </>
  )
}

export function ProductCard({ product, onAddCart }) {
  const { images, name, slug, price, original_price, condition_grade, brand, stock, is_featured } = product
  const imgSrc = firstImage(images)
  const disc   = original_price && original_price > price ? Math.round((1 - price / original_price) * 100) : 0
  const cond   = {
    like_new:   { l: 'Like New',     c: 'badge-success' },
    good:       { l: 'Good',         c: 'badge-primary' },
    fair:       { l: 'Fair',         c: 'badge-warning' },
    acceptable: { l: 'Acceptable',   c: 'badge-secondary' },
  }[condition_grade] || { l: '', c: 'badge-secondary' }

  return (
    <div className="product-card">
      <Link to={`/products/${slug}`} style={{ display: 'block' }}>
        <div className="product-img-wrap">
          <img src={imgSrc} alt={name} onError={e => e.target.src = '/no-image.jpg'} loading="lazy"/>
          <div className="product-badges">
            {disc > 0 && <span className="badge-discount">-{disc}%</span>}
            {is_featured && <span className="badge-hot"><i className="fas fa-fire"/> HOT</span>}
          </div>
          {stock === 0 && <div className="sold-overlay">OUT OF STOCK</div>}
        </div>
      </Link>
      <div className="product-body">
        <div className="product-meta">
          <span className={`badge ${cond.c}`} style={{ fontSize: '.68rem' }}>{cond.l}</span>
          {brand && <span className="product-brand">{brand}</span>}
        </div>
        <Link to={`/products/${slug}`} className="product-name line-clamp-2">{name}</Link>
        <div className="product-prices">
          <span className="price-now">{formatPrice(price)}</span>
          {original_price && <span className="price-old">{formatPrice(original_price)}</span>}
        </div>
        <button className="btn-cart" disabled={stock === 0} onClick={() => onAddCart?.(product.id)}>
          <i className="fas fa-cart-plus"/> {stock === 0 ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>
    </div>
  )
}

export function Pagination({ current, total, onChange }) {
  if (total <= 1) return null
  const pages = []
  const start = Math.max(1, current - 2), end = Math.min(total, current + 2)
  for (let i = start; i <= end; i++) pages.push(i)
  return (
    <div className="pagination">
      <button className="page-btn" disabled={current <= 1} onClick={() => onChange(current - 1)}>« Prev</button>
      {pages.map(p => (
        <button key={p} className={`page-btn${p === current ? ' active' : ''}`} onClick={() => onChange(p)}>{p}</button>
      ))}
      <button className="page-btn" disabled={current >= total} onClick={() => onChange(current + 1)}>Next »</button>
    </div>
  )
}

export function LoadingSpinner() {
  return <div className="loading-wrap"><div className="spinner"/></div>
}
