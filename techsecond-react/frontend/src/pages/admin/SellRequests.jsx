import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'

const fmt = n => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n)

const STATUS_LIST = { pending: 'Pending', reviewing: 'Reviewing', approved: 'Approved', rejected: 'Rejected', paid: 'Paid' }
const STATUS_BADGE = { pending: 'badge-warning', reviewing: 'badge-info', approved: 'badge-success', rejected: 'badge-danger', paid: 'badge-success' }

export default function AdminSellRequests() {
  const [data, setData]       = useState({ requests: [], total: 0 })
  const [status, setStatus]   = useState('')
  const [loading, setLoading] = useState(true)
  const [modal, setModal]     = useState(null)
  const [form, setForm]       = useState({ status: '', admin_note: '' })
  const [saving, setSaving]   = useState(false)

  const load = () => {
    setLoading(true)
    const params = status ? `?status=${status}` : ''
    api.get(`/admin/sell-requests${params}`)
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [status])

  const openModal = (r) => {
    setModal(r)
    setForm({ status: r.status, admin_note: r.admin_note || '' })
  }

  const handleUpdate = async () => {
    setSaving(true)
    try {
      await api.put(`/admin/sell-requests/${modal.id}`, form)
      toast.success('Request updated successfully!')
      setModal(null)
      load()
    } catch { toast.error('Update failed') }
    finally { setSaving(false) }
  }

  const pendingCount = data.requests?.filter(r => r.status === 'pending').length || 0

  return (<>
    <div className="page-header">
      <div>
        <h1 className="page-title"><i className="fas fa-hand-holding-usd" /> Sell Requests</h1>
        <p style={{ fontSize: '.83rem', color: 'var(--text-sub)', marginTop: 4 }}>
          Total {data.total} requests {pendingCount > 0 && <span style={{ color: 'var(--accent)', fontWeight: 700 }}>· {pendingCount} pending</span>}
        </p>
      </div>
    </div>

    {/* Filter tabs */}
    <div className="filter-tabs">
      <button className={`filter-tab${!status ? ' active' : ''}`} onClick={() => setStatus('')}>
        All ({data.total})
      </button>
      {Object.entries(STATUS_LIST).map(([k, v]) => (
        <button key={k} className={`filter-tab${status === k ? ' active' : ''}`} onClick={() => setStatus(k)}>
          {v}
        </button>
      ))}
    </div>

    <div className="admin-card">
      <div style={{ overflowX: 'auto' }}>
        <table className="admin-table">
          <thead>
            <tr><th>#</th><th>Images</th><th>Product to Sell</th><th>Contact</th><th>Expected Price</th><th>Condition</th><th>Status</th><th>Date Submitted</th><th>Handle</th></tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></td></tr>
            ) : (!data.requests || data.requests.length === 0) ? (
              <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-sub)' }}>
                <i className="fas fa-hand-holding-usd" style={{ fontSize: '2rem', display: 'block', marginBottom: 8, color: 'var(--gray-200)' }} />
                No requests
              </td></tr>
            ) : data.requests.map(r => {
              const imgs = Array.isArray(r.images) ? r.images : (typeof r.images === 'string' ? (() => { try { return JSON.parse(r.images) } catch { return [] } })() : [])
              return (
              <tr key={r.id}>
                <td style={{ color: 'var(--text-sub)', fontSize: '.82rem' }}>#{r.id}</td>
                <td>
                  {imgs.length > 0 ? (
                    <div style={{ display: 'flex', gap: 4 }}>
                      {imgs.slice(0, 3).map((img, i) => (
                        <img key={i} src={`/${img}`} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--gray-200)' }} onError={e => e.target.style.display = 'none'} />
                      ))}
                      {imgs.length > 3 && <span style={{ fontSize: '.75rem', color: 'var(--text-sub)', alignSelf: 'center' }}>+{imgs.length - 3}</span>}
                    </div>
                  ) : (
                    <span style={{ color: 'var(--gray-300)', fontSize: '.82rem' }}><i className="fas fa-image" /> No image</span>
                  )}
                </td>
                <td>
                  <div style={{ fontWeight: 700, fontSize: '.88rem' }}>{r.product_name}</div>
                  {(r.brand || r.model_name) && (
                    <div style={{ fontSize: '.78rem', color: 'var(--text-sub)' }}>{r.brand} {r.model_name}</div>
                  )}
                  {r.condition_desc && (
                    <div style={{ fontSize: '.75rem', color: 'var(--text-sub)', marginTop: 2, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.condition_desc}
                    </div>
                  )}
                </td>
                <td>
                  <div style={{ fontWeight: 600, fontSize: '.88rem' }}>{r.contact_name}</div>
                  <div style={{ fontSize: '.78rem', color: 'var(--text-sub)' }}>{r.contact_phone}</div>
                  {r.contact_email && <div style={{ fontSize: '.75rem', color: 'var(--text-sub)' }}>{r.contact_email}</div>}
                </td>
                <td>
                  {r.expected_price
                    ? <span className="text-price">{fmt(r.expected_price)}</span>
                    : <span style={{ color: 'var(--text-sub)', fontSize: '.82rem', fontStyle: 'italic' }}>Negotiable</span>
                  }
                </td>
                <td>
                  {r.condition_desc
                    ? <span style={{ fontSize: '.8rem', maxWidth: 120, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.condition_desc}</span>
                    : <span style={{ color: 'var(--text-sub)', fontSize: '.8rem' }}>—</span>
                  }
                </td>
                <td>
                  <span className={`badge ${STATUS_BADGE[r.status] || 'badge-secondary'}`}>
                    {STATUS_LIST[r.status] || r.status}
                  </span>
                  {r.admin_note && (
                    <div style={{ fontSize: '.72rem', color: 'var(--text-sub)', marginTop: 4, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.admin_note}>
                      <i className="fas fa-comment" style={{ marginRight: 3 }} />{r.admin_note}
                    </div>
                  )}
                </td>
                <td style={{ fontSize: '.78rem', color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                  {new Date(r.created_at).toLocaleDateString('vi-VN')}<br />
                  {new Date(r.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                </td>
                <td>
                  <button className="btn-icon view" title="Process Request" onClick={() => openModal(r)}>
                    <i className="fas fa-cog" />
                  </button>
                </td>
              </tr>
            )})}
          </tbody>
        </table>
      </div>
    </div>

    {/* Modal */}
    {modal && (
      <div className="modal-overlay show" onClick={e => e.target.classList.contains('modal-overlay') && setModal(null)}>
        <div className="modal-box" style={{ maxWidth: 520 }}>
          <div className="modal-header">
            <h4><i className="fas fa-cog" style={{ marginRight: 8 }} />Process Request #{modal.id}</h4>
            <button style={{ fontSize: '1.2rem', color: 'var(--gray-400)', cursor: 'pointer' }} onClick={() => setModal(null)}>×</button>
          </div>
          <div className="modal-body">
            {/* Info */}
            <div style={{ background: 'var(--gray-50)', borderRadius: 8, padding: 14, marginBottom: 16, border: '1px solid var(--gray-200)' }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>{modal.product_name}</div>
              {(modal.brand || modal.model_name) && <div style={{ fontSize: '.85rem', color: 'var(--text-sub)' }}>{modal.brand} {modal.model_name}</div>}
              <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: '.85rem' }}>
                <span><i className="fas fa-user" style={{ color: 'var(--blue)', marginRight: 4 }} />{modal.contact_name}</span>
                <span><i className="fas fa-phone" style={{ color: 'var(--blue)', marginRight: 4 }} />{modal.contact_phone}</span>
              </div>
              {modal.expected_price && (
                <div style={{ marginTop: 6, fontSize: '.88rem', fontWeight: 600, color: 'var(--red)' }}>
                  Expected Price: {fmt(modal.expected_price)}
                </div>
              )}
              {modal.condition_desc && (
                <div style={{ marginTop: 6, fontSize: '.82rem', color: 'var(--text-sub)' }}>
                  <i className="fas fa-info-circle" style={{ marginRight: 4 }} />{modal.condition_desc}
                </div>
              )}
              {/* Images in modal */}
              {(() => {
                const mImgs = Array.isArray(modal.images) ? modal.images : (typeof modal.images === 'string' ? (() => { try { return JSON.parse(modal.images) } catch { return [] } })() : [])
                return mImgs.length > 0 && (
                  <div style={{ marginTop: 10 }}>
                    <p style={{ fontSize: '.75rem', color: 'var(--text-sub)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 6 }}>Device Images</p>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {mImgs.map((img, i) => (
                        <img key={i} src={`/${img}`} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--gray-200)', cursor: 'pointer' }} onClick={() => window.open(`/${img}`, '_blank')} onError={e => e.target.style.display = 'none'} />
                      ))}
                    </div>
                  </div>
                )
              })()}
            </div>

            {/* Status */}
            <div style={{ marginBottom: 14 }}>
              <label className="form-label" style={{ fontSize: '.82rem' }}>Update Status</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {Object.entries(STATUS_LIST).map(([k, v]) => (
                  <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', border: `2px solid ${form.status === k ? 'var(--blue)' : 'var(--gray-200)'}`, borderRadius: 8, cursor: 'pointer', background: form.status === k ? '#eff6ff' : '#fff', transition: 'all .2s', fontSize: '.85rem' }}>
                    <input type="radio" name="status" value={k} checked={form.status === k} onChange={() => setForm(p => ({ ...p, status: k }))} style={{ accentColor: 'var(--blue)' }} />
                    <span className={`badge ${STATUS_BADGE[k]}`} style={{ fontSize: '.65rem' }}>{v}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Note */}
            <div>
              <label className="form-label" style={{ fontSize: '.82rem' }}>Notes / Reason</label>
              <textarea className="admin-input" rows={3} style={{ resize: 'vertical', padding: '8px 12px' }}
                placeholder="Enter notes for customer..."
                value={form.admin_note} onChange={e => setForm(p => ({ ...p, admin_note: e.target.value }))} />
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary btn-sm" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={handleUpdate} disabled={saving}>
              {saving ? 'Saving...' : <><i className="fas fa-save" /> Update</>}
            </button>
          </div>
        </div>
      </div>
    )}
  </>)
}
