import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageLayout } from '../components/Layout'
import api, { formatPrice, sellStatusLabel } from '../utils/api'
import { useAuth } from '../context/AuthContext'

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
        ['profile', '/profile', 'fas fa-user', 'Profile'],
        ['orders', '/my-orders', 'fas fa-clipboard-list', 'Orders'],
        ['sell-requests', '/my-sell-requests', 'fas fa-hand-holding-usd', 'Sell Requests'],
      ].map(([key, to, ic, label]) => (
        <Link key={key} to={to} className={`user-nav-link${active === key ? ' active' : ''}`}>
          <i className={ic} /> {label}
        </Link>
      ))}
      <div className="user-nav-link" style={{ color: 'var(--red)', cursor: 'pointer' }} onClick={() => { logout(); navigate('/') }}>
        <i className="fas fa-sign-out-alt" /> Logout
      </div>
    </aside>
  )
}

const STATUS = {
  pending: { l: 'Pending', c: 'badge-warning', icon: 'fas fa-clock' },
  reviewing: { l: 'Reviewing', c: 'badge-info', icon: 'fas fa-search' },
  approved: { l: 'Approved', c: 'badge-success', icon: 'fas fa-check-circle' },
  rejected: { l: 'Rejected', c: 'badge-danger', icon: 'fas fa-times-circle' },
  paid: { l: 'Paid', c: 'badge-success', icon: 'fas fa-money-bill-wave' },
}

export default function MySellRequests() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    api.get('/my-sell-requests')
      .then(r => setRequests(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const fmt = n => n ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n) : 'Negotiable'

  return (
    <PageLayout>
      <div className="container">
        <div className="user-layout">
          <UserSidebar active="sell-requests" />

          <div className="user-card">
            <div className="user-card-header">
              <h3><i className="fas fa-hand-holding-usd" style={{ color: 'var(--blue)', marginRight: 8 }} />My Sell Requests</h3>
              <Link to="/sell" className="btn btn-primary btn-sm">
                <i className="fas fa-plus" /> New Request
              </Link>
            </div>
            <div className="user-card-body">
              {loading ? (
                <div className="loading-wrap"><div className="spinner" /></div>
              ) : requests.length === 0 ? (
                <div className="empty-state">
                  <i className="fas fa-hand-holding-usd" />
                  <h3>No sell requests yet</h3>
                  <p>Submit a request to sell your device and track its status here</p>
                  <Link to="/sell" className="btn btn-primary">
                    <i className="fas fa-plus" /> Sell Your Device
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {requests.map(r => {
                    const st = STATUS[r.status] || { l: r.status, c: 'badge-secondary', icon: 'fas fa-question' }
                    const isOpen = expanded === r.id
                    return (
                      <div key={r.id}>
                        <div
                          className="order-row"
                          style={{ cursor: 'pointer' }}
                          onClick={() => setExpanded(isOpen ? null : r.id)}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 700, fontSize: '.92rem', color: 'var(--navy)' }}>
                              {r.product_name}
                            </div>
                            <div style={{ fontSize: '.78rem', color: 'var(--text-sub)', marginTop: 3, display: 'flex', gap: 12 }}>
                              {r.brand && <span>{r.brand}</span>}
                              <span>{new Date(r.created_at).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                            </div>
                          </div>
                          <span className={`badge ${st.c}`}>
                            <i className={st.icon} style={{ marginRight: 4 }} />{st.l}
                          </span>
                          {r.expected_price > 0 && (
                            <span style={{ fontWeight: 800, color: 'var(--red)', fontFamily: "'Lexend',sans-serif", fontSize: '.9rem', minWidth: 100, textAlign: 'right' }}>
                              {fmt(r.expected_price)}
                            </span>
                          )}
                          <span style={{ color: 'var(--blue)', fontSize: '.82rem', fontWeight: 600 }}>
                            <i className={`fas fa-chevron-${isOpen ? 'up' : 'down'}`} />
                          </span>
                        </div>

                        {isOpen && (
                          <div style={{ background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderTop: 'none', borderRadius: '0 0 var(--radius) var(--radius)', padding: 18 }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, fontSize: '.88rem' }}>
                              <div>
                                <p style={{ fontSize: '.75rem', color: 'var(--text-sub)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 4 }}>Product</p>
                                <p style={{ fontWeight: 700 }}>{r.product_name}</p>
                                {r.model_name && <p style={{ color: 'var(--text-sub)', fontSize: '.82rem' }}>{r.model_name}</p>}
                              </div>
                              <div>
                                <p style={{ fontSize: '.75rem', color: 'var(--text-sub)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 4 }}>Expected Price</p>
                                <p style={{ fontWeight: 700, color: 'var(--red)' }}>{fmt(r.expected_price)}</p>
                              </div>
                              {r.condition_desc && (
                                <div style={{ gridColumn: '1/3' }}>
                                  <p style={{ fontSize: '.75rem', color: 'var(--text-sub)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 4 }}>Condition</p>
                                  <p>{r.condition_desc}</p>
                                </div>
                              )}
                              {/* Images */}
                              {Array.isArray(r.images) && r.images.length > 0 && (
                                <div style={{ gridColumn: '1/3' }}>
                                  <p style={{ fontSize: '.75rem', color: 'var(--text-sub)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 6 }}>Device Images</p>
                                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                    {r.images.map((img, i) => (
                                      <img key={i} src={`/${img}`} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--gray-200)', cursor: 'pointer' }} onClick={() => window.open(`/${img}`, '_blank')} onError={e => e.target.style.display = 'none'} />
                                    ))}
                                  </div>
                                </div>
                              )}
                              {(r.bank_name || r.bank_account_number) && (
                                <div style={{ gridColumn: '1/3', background: '#fff', padding: 12, borderRadius: 8, border: '1px solid var(--gray-200)' }}>
                                  <p style={{ fontSize: '.75rem', color: 'var(--text-sub)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 6 }}>Bank Account</p>
                                  <div style={{ display: 'flex', gap: 20 }}>
                                    {r.bank_name && <span><strong>Bank:</strong> {r.bank_name}</span>}
                                    {r.bank_account_number && <span><strong>Account:</strong> {r.bank_account_number}</span>}
                                    {r.bank_account_holder && <span><strong>Holder:</strong> {r.bank_account_holder}</span>}
                                  </div>
                                </div>
                              )}
                              {r.admin_note && (
                                <div style={{ gridColumn: '1/3', background: r.status === 'rejected' ? '#fef2f2' : '#f0f9ff', padding: 12, borderRadius: 8, border: `1px solid ${r.status === 'rejected' ? '#fecaca' : '#bae6fd'}` }}>
                                  <p style={{ fontSize: '.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 4, color: r.status === 'rejected' ? 'var(--red)' : 'var(--blue)' }}>Admin Note</p>
                                  <p style={{ fontSize: '.88rem' }}>{r.admin_note}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
