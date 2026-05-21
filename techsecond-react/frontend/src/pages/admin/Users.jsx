import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'

export default function AdminUsers() {
  const [data, setData]       = useState({ users: [], total: 0, total_pages: 1 })
  const [page, setPage]       = useState(1)
  const [search, setSearch]   = useState('')
  const [loading, setLoading] = useState(true)
  const [filter, setFilter]   = useState('')

  const load = () => {
    setLoading(true)
    const params = new URLSearchParams({ page, per_page: 20 })
    if (search) params.set('q', search)
    api.get(`/admin/users?${params}`)
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [page])

  const toggle = async (u) => {
    try {
      await api.put(`/admin/users/${u.id}/toggle`)
      toast.success(`${u.is_active ? 'Locked' : 'Unlocked'} account ${u.username}!`)
      load()
    } catch { toast.error('Update failed') }
  }

  const setRole = async (u, role) => {
    if (!confirm(`${role === 'admin' ? 'Grant Admin' : 'Downgrade to User'} for ${u.username}?`)) return
    try {
      await api.put(`/admin/users/${u.id}/role`, { role })
      toast.success('Role updated successfully!')
      load()
    } catch { toast.error('Update failed') }
  }

  const filtered = filter
    ? data.users.filter(u => u.role === filter)
    : data.users

  const adminCount = data.users.filter(u => u.role === 'admin').length
  const activeCount = data.users.filter(u => u.is_active).length

  return (<>
    <div className="page-header">
      <div>
        <h1 className="page-title"><i className="fas fa-users" /> Users</h1>
        <p style={{ fontSize: '.83rem', color: 'var(--text-sub)', marginTop: 4 }}>
          Total {data.total} accounts · {adminCount} Admin · {activeCount} active
        </p>
      </div>
    </div>

    {/* Filter tabs */}
    <div className="filter-tabs">
      {[['', 'All'], ['user', 'User'], ['admin', 'Admin']].map(([k, v]) => (
        <button key={k} className={`filter-tab${filter === k ? ' active' : ''}`} onClick={() => setFilter(k)}>{v}</button>
      ))}
    </div>

    {/* Search */}
    <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
      <div style={{ position: 'relative', flex: 1 }}>
        <i className="fas fa-search" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
        <input className="admin-input" style={{ paddingLeft: 36 }}
          placeholder="Search username, email, name..." value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && (setPage(1), load())} />
      </div>
      <button className="btn btn-primary btn-sm" onClick={() => { setPage(1); load() }}>
        <i className="fas fa-search" /> Search
      </button>
      {search && <button className="btn btn-secondary btn-sm" onClick={() => { setSearch(''); setPage(1); load() }}>Reset</button>}
    </div>

    <div className="admin-card">
      <div style={{ overflowX: 'auto' }}>
        <table className="admin-table">
          <thead>
            <tr><th>#</th><th>User Info</th><th>Email</th><th>Phone</th><th>Role</th><th>Status</th><th>Created</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-sub)' }}>
                <i className="fas fa-users" style={{ fontSize: '2rem', display: 'block', marginBottom: 8, color: 'var(--gray-200)' }} />
                No users found
              </td></tr>
            ) : filtered.map(u => (
              <tr key={u.id} style={{ opacity: u.is_active ? 1 : .55 }}>
                <td style={{ color: 'var(--text-sub)', fontSize: '.82rem' }}>{u.id}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: u.role === 'admin' ? 'linear-gradient(135deg,var(--blue),var(--cyan))' : 'var(--gray-200)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: u.role === 'admin' ? '#fff' : 'var(--gray-600)', fontSize: '.9rem', flexShrink: 0, fontFamily: "'Lexend',sans-serif", fontWeight: 700 }}>
                      {(u.full_name || u.username || '?')[0].toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '.88rem' }}>{u.full_name || '—'}</div>
                      <div style={{ fontSize: '.75rem', color: 'var(--text-sub)' }}>@{u.username}</div>
                    </div>
                  </div>
                </td>
                <td style={{ fontSize: '.85rem' }}>{u.email}</td>
                <td style={{ fontSize: '.85rem' }}>{u.phone || '—'}</td>
                <td>
                  <span className={`badge ${u.role === 'admin' ? 'badge-danger' : 'badge-primary'}`}>
                    {u.role === 'admin' ? <><i className="fas fa-user-shield" /> Admin</> : <><i className="fas fa-user" /> User</>}
                  </span>
                </td>
                <td>
                  <span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>
                    {u.is_active ? <><i className="fas fa-check-circle" /> Active</> : <><i className="fas fa-ban" /> Locked</>}
                  </span>
                </td>
                <td style={{ fontSize: '.78rem', color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                  {new Date(u.created_at).toLocaleDateString('vi-VN')}
                </td>
                <td>
                  <div className="action-btns">
                    <button className={`btn-icon ${u.is_active ? 'del' : 'view'}`}
                      title={u.is_active ? 'Lock account' : 'Unlock account'}
                      onClick={() => toggle(u)}>
                      <i className={`fas fa-${u.is_active ? 'lock' : 'unlock'}`} />
                    </button>
                    {u.role !== 'admin' ? (
                      <button className="btn-icon tog" title="Grant admin role" onClick={() => setRole(u, 'admin')}>
                        <i className="fas fa-user-shield" />
                      </button>
                    ) : (
                      <button className="btn-icon edit" title="Downgrade to user" onClick={() => setRole(u, 'user')}>
                        <i className="fas fa-user-minus" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.total_pages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 5, padding: 16, borderTop: '1px solid var(--gray-200)' }}>
          <button className="page-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>« Prev</button>
          {Array.from({ length: data.total_pages }, (_, i) => i + 1).map(p => (
            <button key={p} className={`page-btn${p === page ? ' active' : ''}`} onClick={() => setPage(p)}>{p}</button>
          ))}
          <button className="page-btn" disabled={page >= data.total_pages} onClick={() => setPage(p => p + 1)}>Next »</button>
        </div>
      )}
    </div>
  </>)
}
