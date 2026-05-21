// pages/Cart.jsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageLayout, Breadcrumb, LoadingSpinner } from '../components/Layout'
import api, { formatPrice, firstImage } from '../utils/api'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function Cart() {
  const { items, loading, total, updateQty, removeItem, clearCart } = useCart()
  const { user } = useAuth()
  const [form, setForm] = useState({ shipping_name: user?.full_name||'', shipping_phone: user?.phone||'', shipping_address: user?.address||'', payment_method:'cod', notes:'' })
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const handleCheckout = async (e) => {
    e.preventDefault()
    if (!form.shipping_name||!form.shipping_phone||!form.shipping_address) { toast.error('Please fill in all required fields!'); return }
    setSubmitting(true)
    try {
      const { data } = await api.post('/orders', form)
      clearCart()
      navigate(`/order-success?code=${data.order_code}`)
    } catch (e) { toast.error(e.response?.data?.error||'Order placement failed') }
    finally { setSubmitting(false) }
  }

  if (loading) return <PageLayout><LoadingSpinner/></PageLayout>

  return (
    <PageLayout>
      <Breadcrumb items={[{label:'Cart'}]}/>
      <div className="container">
        {items.length === 0 ? (
          <div className="empty-state" style={{padding:'80px 20px'}}>
            <i className="fas fa-shopping-cart"/>
            <h3>Your cart is empty</h3><p>You have no items yet</p>
            <Link to="/products" className="btn btn-primary"><i className="fas fa-shopping-bag"/> Shop Now</Link>
          </div>
        ) : (
          <form onSubmit={handleCheckout}>
            <div className="cart-layout">
              <div>
                <div className="cart-table">
                  <div className="cart-table-header">Cart ({items.length} items)</div>
                  {items.map(item => (
                    <div key={item.product_id} className="cart-item">
                      <img src={firstImage(item.images)} alt={item.name} onError={e=>e.target.src='/no-image.jpg'}/>
                      <div className="cart-item-info">
                        <Link to={`/products/${item.slug}`} className="cart-item-name line-clamp-2">{item.name}</Link>
                        <div className="cart-item-price">{formatPrice(item.price)}</div>
                        <div style={{display:'flex',alignItems:'center',gap:8,marginTop:6}}>
                          <span style={{fontSize:'.82rem',color:'var(--text-sub)'}}>Qty:</span>
                          <input type="number" min={1} max={item.stock} value={item.quantity}
                            style={{width:55,padding:'4px 8px',border:'1px solid var(--gray-200)',borderRadius:6,fontSize:'.85rem'}}
                            onChange={e=>updateQty(item.product_id,+e.target.value)}/>
                          <span style={{fontSize:'.82rem',color:'var(--text-sub)'}}>= <strong>{formatPrice(item.price*item.quantity)}</strong></span>
                        </div>
                      </div>
                      <button type="button" onClick={()=>removeItem(item.product_id)} style={{color:'var(--gray-400)',padding:6,fontSize:'1rem',transition:'all .2s'}}
                        onMouseEnter={e=>e.target.style.color='var(--red)'} onMouseLeave={e=>e.target.style.color='var(--gray-400)'}>
                        <i className="fas fa-trash-alt"/>
                      </button>
                    </div>
                  ))}
                </div>

                {/* Shipping info */}
                <div style={{background:'#fff',borderRadius:'var(--radius)',border:'1px solid var(--gray-200)',padding:20,marginTop:16}}>
                  <h4 style={{fontFamily:"'Lexend',sans-serif",fontWeight:800,marginBottom:16,color:'var(--navy)'}}>
                    <i className="fas fa-map-marker-alt" style={{color:'var(--blue)',marginRight:8}}/>Shipping Information
                  </h4>
                  <div className="form-row-2">
                    <div className="form-group">
                      <label className="form-label">Full Name <span className="req">*</span></label>
                      <div className="input-wrap"><i className="input-icon fas fa-user"/>
                        <input className="form-control" value={form.shipping_name} onChange={e=>setForm(f=>({...f,shipping_name:e.target.value}))} required placeholder="John Doe"/>
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone Number <span className="req">*</span></label>
                      <div className="input-wrap"><i className="input-icon fas fa-phone"/>
                        <input className="form-control" value={form.shipping_phone} onChange={e=>setForm(f=>({...f,shipping_phone:e.target.value}))} required placeholder="0987654321"/>
                      </div>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address <span className="req">*</span></label>
                    <div className="input-wrap"><i className="input-icon fas fa-map-marker-alt"/>
                      <input className="form-control" value={form.shipping_address} onChange={e=>setForm(f=>({...f,shipping_address:e.target.value}))} required placeholder="Street, district, city..."/>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:6}}>
                      {[['cod','fas fa-money-bill-wave','COD - Pay on Delivery'],['bank_transfer','fas fa-university','Bank Transfer'],['momo','fas fa-wallet','MoMo Wallet']].map(([v,ic,l]) => (
                        <label key={v} style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',padding:'10px 16px',border:`2px solid ${form.payment_method===v?'var(--blue)':'var(--gray-200)'}`,borderRadius:8,transition:'all .2s',background:form.payment_method===v?'#eff6ff':'#fff'}}>
                          <input type="radio" name="pm" value={v} checked={form.payment_method===v} onChange={()=>setForm(f=>({...f,payment_method:v}))} style={{accentColor:'var(--blue)'}}/>
                          <i className={ic} style={{color:'var(--blue)'}}/> {l}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <div className="input-wrap"><i className="input-icon fas fa-sticky-note"/>
                      <input className="form-control" value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} placeholder="Order notes..."/>
                    </div>
                  </div>
                </div>
              </div>

              <div className="cart-summary">
                <h3>Order Summary</h3>
                {items.map(i=>(
                  <div key={i.product_id} className="summary-line">
                    <span style={{fontSize:'.82rem'}}>{i.name.substring(0,30)}... ×{i.quantity}</span>
                    <span>{formatPrice(i.price*i.quantity)}</span>
                  </div>
                ))}
                <div className="summary-line"><span>Shipping Fee</span><span style={{color:'var(--green)',fontWeight:700}}>Free</span></div>
                <div className="summary-line" style={{paddingTop:12,fontWeight:800}}>
                  <span>Total</span><span className="summary-total">{formatPrice(total)}</span>
                </div>
                <button type="submit" className="btn btn-danger btn-lg w-full" style={{marginTop:16}} disabled={submitting}>
                  {submitting?<><div className="spinner" style={{width:20,height:20,borderWidth:2}}/> Processing...</>:<><i className="fas fa-credit-card"/> Place Order</>}
                </button>
                <Link to="/products" style={{display:'block',textAlign:'center',marginTop:12,fontSize:'.85rem',color:'var(--blue)'}}>
                  <i className="fas fa-arrow-left"/> Continue Shopping
                </Link>
              </div>
            </div>
          </form>
        )}
      </div>
    </PageLayout>
  )
}
