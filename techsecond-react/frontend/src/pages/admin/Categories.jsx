import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'

const ICON_SUGGESTIONS = [
  'fas fa-mobile-alt', 'fas fa-laptop', 'fas fa-tablet-alt', 'fas fa-clock',
  'fas fa-headphones', 'fas fa-camera', 'fas fa-plug', 'fas fa-gamepad',
  'fas fa-tv', 'fas fa-keyboard', 'fas fa-mouse', 'fas fa-print',
  'fas fa-hdd', 'fas fa-memory', 'fas fa-microchip', 'fas fa-server',
]

export default function AdminCategories() {
  const [cats, setCats]       = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [form, setForm]       = useState({ name: '', icon: 'fas fa-box', sort_order: 0 })
  const [showIcons, setShowIcons] = useState(false)

  const load = () => {
    setLoading(true)
    api.get('/categories').then(r => setCats(r.data)).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleAdd = async e => {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('Please enter a category name!'); return }
    setSaving(true)
    try {
      await api.post('/admin/categories', form)
      toast.success(`Category "${form.name}" added!`)
      setForm({ name: '', icon: 'fas fa-box', sort_order: 0 })
      load()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to add category')
    } finally { setSaving(false) }
  }

  const handleDelete = async (cat) => {
    if (!confirm(`Delete category "${cat.name}"? This action cannot be undone!`)) return
    try {
      await api.delete(`/admin/categories/${cat.id}`)
      toast.success('Category deleted!')
      load()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to delete category')
    }
  }

  const f = k => ({ value: form[k], onChange: e => setForm(p => ({ ...p, [k]: e.target.value })) })

  return (<>
    <div className="page-header">
      <div>
        <h1 className="page-title"><i className="fas fa-tags" /> Product Categories</h1>
        <p style={{ fontSize: '.83rem', color: 'var(--text-sub)', marginTop: 4 }}>{cats.length} categories</p>
      </div>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: 20, alignItems: 'start' }}>
      {/* Add form */}
      <div className="admin-card">
        <div className="admin-card-header"><h3><i className="fas fa-plus-circle" style={{ color: 'var(--blue)', marginRight: 6 }} />Add New Category</h3></div>
        <div style={{ padding: 18 }}>
          <form onSubmit={handleAdd}>
            {/* Name */}
            <div style={{ marginBottom: 14 }}>
              <label className="form-label" style={{ fontSize: '.82rem' }}>Category Name <span style={{ color: 'var(--red)' }}>*</span></label>
              <input className="admin-input" placeholder="e.g. Smartphone, Laptop..." required {...f('name')} />
            </div>

            {/* Icon */}
            <div style={{ marginBottom: 14 }}>
              <label className="form-label" style={{ fontSize: '.82rem' }}>Icon</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <div style={{ width: 40, height: 40, background: 'linear-gradient(135deg,var(--blue),var(--cyan))', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
                  <i className={form.icon} />
                </div>
                <input className="admin-input" placeholder="fas fa-mobile-alt" {...f('icon')} />
              </div>
              {/* Icon suggestions */}
              <div style={{ marginTop: 8 }}>
                <button type="button" style={{ fontSize: '.75rem', color: 'var(--blue)', cursor: 'pointer', background: 'none', border: 'none' }} onClick={() => setShowIcons(v => !v)}>
                  <i className="fas fa-th" /> {showIcons ? 'Hide' : 'Choose'} suggested icons
                </button>
                {showIcons && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {ICON_SUGGESTIONS.map(ic => (
                      <button key={ic} type="button"
                        onClick={() => { setForm(p => ({ ...p, icon: ic })); setShowIcons(false) }}
                        title={ic}
                        style={{ width: 36, height: 36, border: `2px solid ${form.icon === ic ? 'var(--blue)' : 'var(--gray-200)'}`, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: form.icon === ic ? '#eff6ff' : '#fff', color: form.icon === ic ? 'var(--blue)' : 'var(--gray-600)', transition: 'all .2s', fontSize: '.9rem' }}>
                        <i className={ic} />
                      </button>
                    ))}
                  </div>
                )}
                <p style={{ fontSize: '.72rem', color: 'var(--text-sub)', marginTop: 4 }}>
                  Browse more at <a href="https://fontawesome.com/icons" target="_blank" rel="noreferrer" style={{ color: 'var(--blue)' }}>fontawesome.com/icons</a>
                </p>
              </div>
            </div>

            {/* Sort order */}
            <div style={{ marginBottom: 16 }}>
              <label className="form-label" style={{ fontSize: '.82rem' }}>Sort Order</label>
              <input className="admin-input" type="number" min={0} {...f('sort_order')} />
              <p style={{ fontSize: '.72rem', color: 'var(--text-sub)', marginTop: 4 }}>Smaller numbers appear first</p>
            </div>

            <button type="submit" className="btn btn-primary w-full" disabled={saving}>
              {saving ? 'Adding...' : <><i className="fas fa-plus" /> Add Category</>}
            </button>
          </form>
        </div>
      </div>

      {/* List */}
      <div className="admin-card">
        <div className="admin-card-header">
          <h3><i className="fas fa-list" style={{ color: 'var(--blue)', marginRight: 6 }} />Category List ({cats.length})</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr><th>Icon</th><th>Category Name</th><th>Slug</th><th>Order</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></td></tr>
              ) : cats.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-sub)' }}>
                  No categories found
                </td></tr>
              ) : cats.map(c => (
                <tr key={c.id}>
                  <td>
                    <div style={{ width: 38, height: 38, background: 'linear-gradient(135deg,var(--blue),var(--cyan))', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '1rem' }}>
                      <i className={c.icon} />
                    </div>
                  </td>
                  <td><strong style={{ fontSize: '.9rem' }}>{c.name}</strong></td>
                  <td>
                    <code style={{ fontSize: '.75rem', background: 'var(--gray-100)', padding: '2px 8px', borderRadius: 4, color: 'var(--text-sub)' }}>
                      {c.slug}
                    </code>
                  </td>
                  <td style={{ fontSize: '.85rem', color: 'var(--text-sub)' }}>{c.sort_order}</td>
                  <td>
                    <span className={`badge ${c.is_active ? 'badge-success' : 'badge-danger'}`}>
                      {c.is_active ? 'Visible' : 'Hidden'}
                    </span>
                  </td>
                  <td>
                    <div className="action-btns">
                      <button className="btn-icon del" title="Delete category" onClick={() => handleDelete(c)}>
                        <i className="fas fa-trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Info */}
        <div style={{ padding: '12px 16px', background: 'var(--gray-50)', borderTop: '1px solid var(--gray-200)', fontSize: '.78rem', color: 'var(--text-sub)' }}>
          <i className="fas fa-info-circle" style={{ color: 'var(--blue)', marginRight: 6 }} />
          Categories with linked products cannot be deleted. Move products to another category first.
        </div>
      </div>
    </div>
  </>)
}
