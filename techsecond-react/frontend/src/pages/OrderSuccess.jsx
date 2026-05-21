import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageLayout } from '../components/Layout'
import api from '../utils/api'

const fmt = n => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n)

export default function OrderSuccess() {
  const [searchParams] = useSearchParams()
  const [order, setOrder]   = useState(null)
  const [loading, setLoading] = useState(true)
  const code = searchParams.get('code')

  useEffect(() => {
    if (!code) { setLoading(false); return }
    api.get(`/orders/${code}`)
      .then(r => setOrder(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [code])

  const STATUS = {
    pending:   { l: 'Pending', c: '#f59e0b' },
    confirmed: { l: 'Confirmed',  c: '#3b82f6' },
    shipping:  { l: 'Shipping',    c: '#1352d3' },
    delivered: { l: 'Delivered',      c: '#10b981' },
    cancelled: { l: 'Cancelled',       c: '#ef4444' },
  }

  return (
    <PageLayout>
      <div className="container" style={{ padding: '50px 20px' }}>
        <div style={{ maxWidth: 640, margin: '0 auto' }}>

          {/* Success card */}
          <div style={{ background: '#fff', borderRadius: 'var(--radius-lg)', padding: 40, textAlign: 'center', boxShadow: 'var(--shadow-lg)', border: '1px solid var(--gray-200)', marginBottom: 24 }}>
            {/* Icon */}
            <div style={{ width: 80, height: 80, background: 'linear-gradient(135deg,#10b981,#059669)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', fontSize: '2rem', color: '#fff', boxShadow: '0 8px 24px rgba(16,185,129,.3)' }}>
              <i className="fas fa-check" />
            </div>

            <h1 style={{ fontFamily: "'Lexend',sans-serif", fontWeight: 900, fontSize: '1.8rem', color: 'var(--navy)', marginBottom: 8 }}>
              Order placed successfully!
            </h1>
            <p style={{ color: 'var(--text-sub)', marginBottom: 16 }}>
              Thank you for shopping with <strong>TechSecond</strong>
            </p>

            {/* Order code */}
            <div style={{ background: 'var(--gray-50)', borderRadius: 10, padding: '12px 20px', display: 'inline-block', marginBottom: 20, border: '1px dashed var(--gray-300)' }}>
              <p style={{ fontSize: '.78rem', color: 'var(--text-sub)', marginBottom: 4 }}>Your order code</p>
              <p style={{ fontFamily: "'Lexend',sans-serif", fontWeight: 900, fontSize: '1.3rem', color: 'var(--blue)', letterSpacing: 2 }}>{code}</p>
            </div>

            <p style={{ fontSize: '.88rem', color: 'var(--text-sub)', marginBottom: 28 }}>
              <i className="fas fa-phone" style={{ color: 'var(--blue)', marginRight: 6 }} />
              We will call to confirm within <strong>30 minutes</strong>
            </p>

            {/* Steps */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginBottom: 28 }}>
              {[
                ['fas fa-check-circle', '#10b981', 'Order', 'Success'],
                ['fas fa-phone', '#3b82f6', 'Confirmation', '~30 mins'],
                ['fas fa-truck', '#f59e0b', 'Shipping', '1-3 days'],
                ['fas fa-box-open', '#8b5cf6', 'Delivery', 'At your door'],
              ].map(([ic, cl, t, s]) => (
                <div key={t} style={{ background: 'var(--gray-50)', borderRadius: 8, padding: 12, textAlign: 'center' }}>
                  <i className={ic} style={{ fontSize: '1.4rem', color: cl, display: 'block', marginBottom: 6 }} />
                  <div style={{ fontSize: '.78rem', fontWeight: 700, color: 'var(--text)' }}>{t}</div>
                  <div style={{ fontSize: '.72rem', color: 'var(--text-sub)' }}>{s}</div>
                </div>
              ))}
            </div>

            {/* Buttons */}
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/my-orders" className="btn btn-primary">
                <i className="fas fa-clipboard-list" /> View Orders
              </Link>
              <Link to="/products" className="btn btn-secondary">
                <i className="fas fa-shopping-bag" /> Continue Shopping
              </Link>
            </div>
          </div>

          {/* Order detail */}
          {loading ? (
            <div className="loading-wrap"><div className="spinner" /></div>
          ) : order && (
            <div style={{ background: '#fff', borderRadius: 'var(--radius-lg)', padding: 24, boxShadow: 'var(--shadow)', border: '1px solid var(--gray-200)' }}>
              <h3 style={{ fontFamily: "'Lexend',sans-serif", fontWeight: 800, marginBottom: 16, color: 'var(--navy)', fontSize: '1rem' }}>
                <i className="fas fa-receipt" style={{ color: 'var(--blue)', marginRight: 8 }} />Order Details
              </h3>

              {/* Shipping */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16, background: 'var(--gray-50)', borderRadius: 8, padding: 14 }}>
                <div>
                  <p style={{ fontSize: '.75rem', color: 'var(--text-sub)', marginBottom: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>Ship To</p>
                  <p style={{ fontWeight: 700 }}>{order.shipping_name}</p>
                  <p style={{ fontSize: '.85rem', color: 'var(--text-sub)' }}>{order.shipping_phone}</p>
                  <p style={{ fontSize: '.82rem', marginTop: 4 }}>{order.shipping_address}</p>
                </div>
                <div>
                  <p style={{ fontSize: '.75rem', color: 'var(--text-sub)', marginBottom: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>Payment</p>
                  <span className="badge badge-secondary">
                    {{ cod: 'COD - Pay on Delivery', bank_transfer: 'Bank Transfer', momo: 'MoMo Wallet' }[order.payment_method] || 'COD'}
                  </span>
                  {order.notes && <p style={{ fontSize: '.82rem', marginTop: 8, color: 'var(--text-sub)' }}>Notes: {order.notes}</p>}
                </div>
              </div>

              {/* Items */}
              <div style={{ border: '1px solid var(--gray-200)', borderRadius: 8, overflow: 'hidden', marginBottom: 14 }}>
                {order.items?.map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderBottom: i < order.items.length - 1 ? '1px solid var(--gray-100)' : 'none' }}>
                    {item.product_image && (
                      <img src={`/${item.product_image}`} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 7, border: '1px solid var(--gray-200)', flexShrink: 0 }} onError={e => e.target.style.display = 'none'} />
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '.9rem', marginBottom: 2 }}>{item.product_name}</div>
                      <div style={{ fontSize: '.78rem', color: 'var(--text-sub)' }}>
                        {fmt(item.price)} × {item.quantity}
                      </div>
                    </div>
                    <div style={{ fontWeight: 800, color: 'var(--red)', fontFamily: "'Lexend',sans-serif" }}>
                      {fmt(item.price * item.quantity)}
                    </div>
                  </div>
                ))}
                {/* Total */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', background: 'var(--gray-50)', borderTop: '2px solid var(--gray-200)' }}>
                  <div>
                    <span style={{ fontSize: '.85rem', color: 'var(--text-sub)', marginRight: 16 }}>Shipping fee: <strong style={{ color: 'var(--green)' }}>Free</strong></span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '.78rem', color: 'var(--text-sub)', marginBottom: 2 }}>Total</div>
                    <div style={{ fontFamily: "'Lexend',sans-serif", fontWeight: 900, fontSize: '1.3rem', color: 'var(--red)' }}>
                      {fmt(order.total_amount)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact */}
              <div style={{ background: 'linear-gradient(135deg,var(--navy),var(--blue))', borderRadius: 8, padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <p style={{ color: 'rgba(255,255,255,.8)', fontSize: '.82rem', marginBottom: 2 }}>Need help? Contact us now</p>
                  <p style={{ color: '#fff', fontWeight: 700 }}><i className="fas fa-phone" style={{ color: 'var(--cyan)', marginRight: 6 }} />0795 507 777</p>
                </div>
                <a href="tel:0795507777" className="btn btn-ghost btn-sm">
                  <i className="fas fa-phone" /> Call now
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  )
}
