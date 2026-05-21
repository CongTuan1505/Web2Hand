import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageLayout } from '../components/Layout'
import api from '../utils/api'
import { useAuth } from '../context/AuthContext'

const fmt = n => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n)

const STATUS = {
  pending:   { l: 'Pending', c: 'badge-warning' },
  confirmed: { l: 'Confirmed',  c: 'badge-info' },
  shipping:  { l: 'Shipping',    c: 'badge-primary' },
  delivered: { l: 'Delivered',      c: 'badge-success' },
  cancelled: { l: 'Cancelled',       c: 'badge-danger' },
  returned:  { l: 'Returned',  c: 'badge-secondary' },
}

function UserSidebar({ active }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <aside className="user-sidebar">
      <div className="user-avatar">
        <div className="avatar-circle"><i className="fas fa-user" /></div>
        <p className="user-name">{user?.full_name || user?.username}</p>
        <p className="user-email">{user?.email}</p>
      </div>
      {[
        ['profile',  '/profile',   'fas fa-user',           'Profile'],
        ['orders',   '/my-orders', 'fas fa-clipboard-list', 'Orders'],
        ['sell-requests',     '/my-sell-requests', 'fas fa-hand-holding-usd','Sell Requests'],
      ].map(([key, to, ic, label]) => (
        <Link key={key} to={to} className={`user-nav-link${active === key ? ' active' : ''}`}>
          <i className={ic} /> {label}
        </Link>
      ))}
      <div
        className="user-nav-link"
        style={{ color: 'var(--red)', cursor: 'pointer' }}
        onClick={() => { logout(); navigate('/') }}
      >
        <i className="fas fa-sign-out-alt" /> Logout
      </div>
    </aside>
  )
}

export default function MyOrders() {
  const [orders, setOrders]   = useState([])
  const [loading, setLoading] = useState(true)
  const [detail, setDetail]   = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    api.get('/orders')
      .then(r => setOrders(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const openDetail = async (code) => {
    setDetailLoading(true)
    try {
      const { data } = await api.get(`/orders/${code}`)
      setDetail(data)
    } catch { }
    finally { setDetailLoading(false) }
  }

  return (
    <PageLayout>
      <div className="container">
        <div className="user-layout">
          <UserSidebar active="orders" />

          <div className="user-card">
            <div className="user-card-header">
              <h3><i className="fas fa-clipboard-list" style={{ color: 'var(--blue)', marginRight: 8 }} />My Orders</h3>
            </div>
            <div className="user-card-body">
              {loading ? (
                <div className="loading-wrap"><div className="spinner" /></div>
              ) : orders.length === 0 ? (
                <div className="empty-state">
                  <i className="fas fa-clipboard-list" />
                  <h3>No orders yet</h3>
                  <p>Start shopping and come back here to track your orders</p>
                  <Link to="/products" className="btn btn-primary">
                    <i className="fas fa-shopping-bag" /> Shop Now
                  </Link>
                </div>
              ) : (
                orders.map(o => {
                  const st = STATUS[o.status] || { l: o.status, c: 'badge-secondary' }
                  const isOpen = detail?.order_code === o.order_code
                  return (
                    <div key={o.id} style={{ marginBottom: 10 }}>
                      <div className="order-row" style={{ cursor: 'pointer' }} onClick={() => isOpen ? setDetail(null) : openDetail(o.order_code)}>
                        <div style={{ flex: 1 }}>
                          <div className="order-code">{o.order_code}</div>
                          <div style={{ fontSize: '.78rem', color: 'var(--text-sub)', marginTop: 3 }}>
                            {new Date(o.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                        <span className={`badge ${st.c}`}>{st.l}</span>
                        <span className="order-amount">{fmt(o.total_amount)}</span>
                        <span style={{ color: 'var(--blue)', fontSize: '.82rem', fontWeight: 600 }}>
                          <i className={`fas fa-chevron-${isOpen ? 'up' : 'down'}`} />
                        </span>
                      </div>

                      {/* Detail panel */}
                      {isOpen && (
                        <div style={{ background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderTop: 'none', borderRadius: '0 0 var(--radius) var(--radius)', padding: 16 }}>
                          {detailLoading ? (
                            <div className="loading-wrap" style={{ padding: 20 }}><div className="spinner" /></div>
                          ) : detail && (<>
                            {/* Shipping info */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                              <div>
                              <p style={{ fontSize: '.78rem', color: 'var(--text-sub)', marginBottom: 4 }}>Recipient</p>
                                <p style={{ fontWeight: 700, fontSize: '.9rem' }}>{detail.shipping_name}</p>
                                <p style={{ fontSize: '.85rem' }}>{detail.shipping_phone}</p>
                              </div>
                              <div>
                                <p style={{ fontSize: '.78rem', color: 'var(--text-sub)', marginBottom: 4 }}>Shipping Address</p>
                                <p style={{ fontSize: '.85rem' }}>{detail.shipping_address}</p>
                              </div>
                              <div>
                                <p style={{ fontSize: '.78rem', color: 'var(--text-sub)', marginBottom: 4 }}>Payment</p>
                                <span className="badge badge-secondary">
                                  {{ cod: 'COD', bank_transfer: 'Bank Transfer', momo: 'MoMo' }[detail.payment_method] || 'COD'}
                                </span>
                              </div>
                              {detail.notes && (
                                <div>
                                  <p style={{ fontSize: '.78rem', color: 'var(--text-sub)', marginBottom: 4 }}>Notes</p>
                                  <p style={{ fontSize: '.85rem' }}>{detail.notes}</p>
                                </div>
                              )}
                            </div>

                            {/* Items */}
                            <div style={{ background: '#fff', borderRadius: 8, border: '1px solid var(--gray-200)', overflow: 'hidden' }}>
                              {detail.items?.map((item, i) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderBottom: i < detail.items.length - 1 ? '1px solid var(--gray-100)' : 'none' }}>
                                  {item.product_image && (
                                    <img src={`/${item.product_image}`} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--gray-200)', flexShrink: 0 }} onError={e => e.target.style.display = 'none'} />
                                  )}
                                  <div style={{ flex: 1, fontSize: '.88rem' }}>
                                    <div style={{ fontWeight: 600 }}>{item.product_name}</div>
                                    <div style={{ color: 'var(--text-sub)', fontSize: '.78rem' }}>x{item.quantity}</div>
                                  </div>
                                  <div style={{ fontWeight: 700, color: 'var(--red)', fontFamily: "'Lexend',sans-serif" }}>
                                    {fmt(item.price * item.quantity)}
                                  </div>
                                </div>
                              ))}
                              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 14px', background: 'var(--gray-50)', fontWeight: 800 }}>
                                <span>Total</span>
                                <span style={{ color: 'var(--red)', fontFamily: "'Lexend',sans-serif", fontSize: '1.05rem' }}>{fmt(detail.total_amount)}</span>
                              </div>
                            </div>
                          </>)}
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
