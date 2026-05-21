import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import toast from 'react-hot-toast'

export default function Register() {
  const [form, setForm] = useState({
    username: '', email: '', password: '', confirm_password: '',
    full_name: '', phone: ''
  })
  const [showPw, setShowPw]     = useState(false)
  const [loading, setLoading]   = useState(false)
  const [errors, setErrors]     = useState([])
  const { register }  = useAuth()
  const { fetchCart } = useCart()
  const navigate      = useNavigate()

  const f = k => ({ value: form[k], onChange: e => setForm(p => ({ ...p, [k]: e.target.value })) })

  const validate = () => {
    const errs = []
    if (!form.username || form.username.length < 4) errs.push('Username must be at least 4 characters!')
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) errs.push('Invalid email!')
    if (!form.password || form.password.length < 6) errs.push('Password must be at least 6 characters!')
    if (form.password !== form.confirm_password) errs.push("Password confirmation doesn't match!")
    return errs
  }

  const handleSubmit = async e => {
    e.preventDefault()
    const errs = validate()
    if (errs.length) { setErrors(errs); return }
    setErrors([])
    setLoading(true)
    try {
      await register(form)
      await fetchCart()
      toast.success('Registration successful! Welcome to TechSecond!')
      navigate('/')
    } catch (e) {
      toast.error(e.response?.data?.error || 'Registration failed, please try again!')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-box" style={{ maxWidth: 960 }}>
        {/* Left */}
        <div className="auth-left">
          <Link to="/" style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,.1)', borderRadius: 10, padding: '6px 14px', gap: 2, width: 'fit-content', marginBottom: 24, textDecoration: 'none' }}>
            <span className="logo-2nd">2nd</span><span className="logo-tech">Tech</span>
          </Link>
          <h2>Create New Account!</h2>
          <p>Join Vietnam's largest tech trading community</p>
          <div className="auth-features">
            {[
              ['fas fa-gift',    'Exclusive member offers'],
              ['fas fa-history', 'Easy order history tracking'],
              ['fas fa-bell',    'Latest product notifications'],
              ['fas fa-shield-alt', 'Absolute information security'],
              ['fas fa-headset', '24/7 dedicated support'],
            ].map(([ic, t]) => (
              <div key={t} className="auth-feature"><i className={ic} /> {t}</div>
            ))}
          </div>
          {/* Stats */}
          <div style={{ display: 'flex', gap: 16, marginTop: 24 }}>
            {[['10K+', 'Members'], ['5K+', 'Products'], ['99%', 'Satisfied']].map(([n, l]) => (
              <div key={l} style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'Lexend',sans-serif", fontWeight: 900, fontSize: '1.3rem', color: 'var(--cyan)' }}>{n}</div>
                <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,.6)' }}>{l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right */}
        <div className="auth-right">
          <h3>Sign Up</h3>
          <p className="auth-subtitle">Fill in the information to create a free account</p>

          {/* Errors */}
          {errors.length > 0 && (
            <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 10, padding: '12px 14px', marginBottom: 16 }}>
              {errors.map((e, i) => (
                <div key={i} style={{ fontSize: '.85rem', color: '#991b1b', display: 'flex', alignItems: 'center', gap: 6, marginBottom: i < errors.length - 1 ? 4 : 0 }}>
                  <i className="fas fa-times-circle" /> {e}
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <div className="input-wrap">
                  <i className="input-icon fas fa-id-card" />
                  <input className="form-control" placeholder="John Doe" {...f('full_name')} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <div className="input-wrap">
                  <i className="input-icon fas fa-phone" />
                  <input className="form-control" placeholder="+84 123 456 789" type="tel" {...f('phone')} />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Username <span className="req">*</span></label>
              <div className="input-wrap">
                <i className="input-icon fas fa-user" />
                <input className="form-control" placeholder="At least 4 characters" required autoFocus {...f('username')} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email <span className="req">*</span></label>
              <div className="input-wrap">
                <i className="input-icon fas fa-envelope" />
                <input className="form-control" type="email" placeholder="email@example.com" required {...f('email')} />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Password <span className="req">*</span></label>
                <div className="input-wrap">
                  <i className="input-icon fas fa-lock" />
                  <input className="form-control" type={showPw ? 'text' : 'password'} placeholder="Minimum 6 characters" required {...f('password')} />
                  <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', color: 'var(--gray-400)' }} onClick={() => setShowPw(v => !v)}>
                    <i className={`fas fa-eye${showPw ? '-slash' : ''}`} />
                  </span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password <span className="req">*</span></label>
                <div className="input-wrap">
                  <i className="input-icon fas fa-lock" />
                  <input className="form-control" type={showPw ? 'text' : 'password'} placeholder="Re-enter password" required {...f('confirm_password')} />
                </div>
              </div>
            </div>

            {/* Password strength */}
            {form.password && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
                  {[1, 2, 3, 4].map(i => {
                    const strength = [form.password.length >= 6, /[A-Z]/.test(form.password), /[0-9]/.test(form.password), /[^A-Za-z0-9]/.test(form.password)].filter(Boolean).length
                    return <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= strength ? (strength <= 1 ? 'var(--red)' : strength <= 2 ? 'var(--accent)' : 'var(--green)') : 'var(--gray-200)', transition: 'all .3s' }} />
                  })}
                </div>
                <span style={{ fontSize: '.72rem', color: 'var(--text-sub)' }}>
                  {(() => { const s = [form.password.length >= 6, /[A-Z]/.test(form.password), /[0-9]/.test(form.password), /[^A-Za-z0-9]/.test(form.password)].filter(Boolean).length; return s <= 1 ? '😟 Weak' : s <= 2 ? '😐 Fair' : s <= 3 ? '😊 Good' : '💪 Strong' })()}
                </span>
              </div>
            )}

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', fontSize: '.83rem', color: 'var(--text-sub)' }}>
                <input type="checkbox" required style={{ marginTop: 3, accentColor: 'var(--blue)', flexShrink: 0 }} />
                I agree with <a href="#" style={{ color: 'var(--blue)' }}>Terms of Service</a> and <a href="#" style={{ color: 'var(--blue)' }}>Privacy Policy</a>
              </label>
            </div>

            <button type="submit" className="btn btn-primary w-full" style={{ padding: '12px', marginBottom: 16 }} disabled={loading}>
              {loading
                ? <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Creating account...</>
                : <><i className="fas fa-user-plus" /> Create Free Account</>
              }
            </button>
          </form>

          <div className="auth-divider"><span>or</span></div>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in now</Link></p>
        </div>
      </div>
    </div>
  )
}
