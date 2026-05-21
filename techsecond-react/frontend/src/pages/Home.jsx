// pages/Home.jsx
import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageLayout, ProductCard } from '../components/Layout'
import api, { formatPrice } from '../utils/api'
import { useCart } from '../context/CartContext'
import toast from 'react-hot-toast'

export default function Home() {
  const [categories, setCategories] = useState([])
  const [featured, setFeatured] = useState([])
  const [newProds, setNewProds] = useState([])
  const { addToCart } = useCart()
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/categories').then(r => setCategories(r.data)).catch(() => {})
    api.get('/products?featured=1&per_page=8').then(r => setFeatured(r.data.products)).catch(() => {})
    api.get('/products?per_page=8&sort=newest').then(r => setNewProds(r.data.products)).catch(() => {})
  }, [])

  const handleAddCart = async (id) => {
    try { await addToCart(id); toast.success('Added to cart!') }
    catch (e) { toast.error(e.response?.data?.error || 'Failed to add to cart'); if (!localStorage.getItem('token')) navigate('/login') }
  }

  return (
    <PageLayout>
      {/* Hero */}
      <section className="hero">
        <div className="container">
          <div className="hero-inner">
            <div className="hero-text">
              <span className="hero-sub"><i className="fas fa-award"/> Vietnam's #1 tech marketplace</span>
              <h1 className="hero-title">Buy from people who don't need it<br/><span>Sell to people who do</span></h1>
              <p className="hero-desc">Premium pre-owned tech products - 100-point inspection, trusted warranty, 7-day returns.</p>
              <div className="hero-btns">
                <Link to="/products" className="btn btn-primary btn-lg"><i className="fas fa-shopping-bag"/> Shop Now</Link>
                <Link to="/sell" className="btn btn-ghost btn-lg"><i className="fas fa-hand-holding-usd"/> Sell Device</Link>
              </div>
            </div>
            <div className="hero-cards">
              {[
                { icon:'fab fa-apple', sub:'Featured Product', name:'iPhone 14 Pro Max', price:'22.500.000 ₫' },
                { icon:'fas fa-laptop', sub:'Premium Laptop', name:'MacBook Pro M2', price:'28.000.000 ₫' },
                { icon:'fas fa-mobile-alt', sub:'Android flagship', name:'Galaxy S23 Ultra', price:'18.500.000 ₫' },
              ].map(c => (
                <div key={c.name} className="hero-card">
                  <div className="hero-card-icon"><i className={c.icon}/></div>
                  <div className="hero-card-info">
                    <span>{c.sub}</span>
                    <strong>{c.name}</strong>
                    <em>{c.price}</em>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <div className="features-strip">
        <div className="container">
          <div className="features-grid">
            {[['fas fa-shield-alt','100-point inspection','Quality guaranteed'],['fas fa-undo-alt','7-day returns','No extra fees'],['fas fa-truck','Nationwide shipping','Secure packaging'],['fas fa-certificate','Official warranty','Transparent and trusted'],['fas fa-headset','24/7 support','Dedicated assistance']].map(([ic,t,s]) => (
              <div key={t} className="feature-item">
                <i className={ic}/>
                <div><strong>{t}</strong><span>{s}</span></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Categories */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title"><i className="fas fa-th-large" style={{color:'var(--blue)'}}/>Categories</h2>
            <Link to="/products" className="view-all">View All <i className="fas fa-arrow-right"/></Link>
          </div>
          <div className="cats-grid">
            {categories.map(c => (
              <Link key={c.id} to={`/products?category=${c.slug}`} className="cat-card">
                <div className="cat-card-icon"><i className={c.icon}/></div>
                <span>{c.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <section className="section" style={{background:'#fff',padding:'44px 0'}}>
          <div className="container">
            <div className="section-header">
              <h2 className="section-title"><i className="fas fa-fire" style={{color:'var(--red)'}}/>Featured Products</h2>
              <Link to="/products?featured=1" className="view-all">View All <i className="fas fa-arrow-right"/></Link>
            </div>
            <div className="products-grid">
              {featured.map(p => <ProductCard key={p.id} product={p} onAddCart={handleAddCart}/>)}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-inner">
            <div className="cta-text">
              <h2>Have tech devices to sell?</h2>
              <p>We buy all pre-owned tech devices at competitive prices. Contact us now for a free valuation!</p>
              <div className="cta-phones">
                <a href="tel:0795507777" className="cta-phone-btn">
                  <i className="fas fa-phone-alt"/><div><span>Buyback Hotline</span><strong>0795 507 777</strong></div>
                </a>
                <Link to="/sell" className="cta-phone-btn">
                  <i className="fas fa-hand-holding-usd"/><div><span>Submit Online Request</span><strong>Free</strong></div>
                </Link>
              </div>
            </div>
            <div className="floating-icons">
              {['fab fa-apple','fas fa-laptop','fas fa-mobile-alt'].map(ic => (
                <div key={ic} className="float-icon"><i className={ic}/></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* New */}
      {newProds.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-header">
              <h2 className="section-title"><i className="fas fa-clock" style={{color:'var(--blue)'}}/>New Arrivals</h2>
              <Link to="/products?sort=newest" className="view-all">View All <i className="fas fa-arrow-right"/></Link>
            </div>
            <div className="products-grid">
              {newProds.map(p => <ProductCard key={p.id} product={p} onAddCart={handleAddCart}/>)}
            </div>
          </div>
        </section>
      )}
    </PageLayout>
  )
}
