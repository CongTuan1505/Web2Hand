// pages/Login.jsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import toast from 'react-hot-toast'

function EyeToggle({ show, onToggle }) {
  return <span style={{position:'absolute',right:10,top:'50%',transform:'translateY(-50%)',cursor:'pointer',color:'var(--gray-400)'}} onClick={onToggle}><i className={`fas fa-eye${show?'-slash':''}`}/></span>
}

export function Login() {
  const [form, setForm] = useState({ login:'', password:'' })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const { fetchCart } = useCart()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true)
    try {
      const user = await login(form)
      await fetchCart()
      toast.success(`Welcome ${user.full_name||user.username}!`)
      navigate(user.role==='admin'?'/admin':'/')
    } catch(e) { toast.error(e.response?.data?.error||'Login error') }
    finally { setLoading(false) }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-box">
        <div className="auth-left">
          <Link to="/" style={{display:'flex',alignItems:'center',background:'rgba(255,255,255,.1)',borderRadius:10,padding:'6px 14px',gap:2,width:'fit-content',marginBottom:24}}>
            <span className="logo-2nd">2nd</span><span className="logo-tech">Tech</span>
          </Link>
          <h2>Welcome Back!</h2>
          <p>"Buy from the bored, Sell to the needy"</p>
          <div className="auth-features">
            {[['fas fa-shield-alt','Safe shopping, clear warranty'],['fas fa-truck','Fast nationwide shipping'],['fas fa-undo','Easy returns within 7 days'],['fas fa-headset','24/7 customer support']].map(([ic,t])=>(<div key={t} className="auth-feature"><i className={ic}/> {t}</div>))}
          </div>
        </div>
        <div className="auth-right">
          <h3>Login</h3>
          <p className="auth-subtitle">Enter your account information</p>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Username / Email</label>
              <div className="input-wrap"><i className="input-icon fas fa-user"/>
                <input className="form-control" placeholder="Username or email" value={form.login} onChange={e=>setForm(f=>({...f,login:e.target.value}))} required autoFocus/>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-wrap"><i className="input-icon fas fa-lock"/>
                <input className="form-control" type={showPw?'text':'password'} placeholder="Password" value={form.password} onChange={e=>setForm(f=>({...f,password:e.target.value}))} required/>
                <EyeToggle show={showPw} onToggle={()=>setShowPw(v=>!v)}/>
              </div>
            </div>
            <button type="submit" className="btn btn-primary w-full" style={{padding:'12px',marginBottom:16}} disabled={loading}>
              {loading?'Logging in...': <><i className="fas fa-sign-in-alt"/> Login</>}
            </button>
          </form>
          <div className="auth-divider"><span>or</span></div>
          <p className="auth-switch">Don't have an account? <Link to="/register">Sign up now</Link></p>
        </div>
      </div>
    </div>
  )
}

export function Register() {
  const [form, setForm] = useState({ username:'', email:'', password:'', confirm_password:'', full_name:'', phone:'' })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const { fetchCart } = useCart()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirm_password) { toast.error('Passwords do not match!'); return }
    setLoading(true)
    try {
      const user = await register(form)
      await fetchCart()
      toast.success('Registration successful!')
      navigate('/')
    } catch(e) { toast.error(e.response?.data?.error||'Registration error') }
    finally { setLoading(false) }
  }

  const f = (k) => ({ value: form[k], onChange: e => setForm(p=>({...p,[k]:e.target.value})) })

  return (
    <div className="auth-wrapper">
      <div className="auth-box" style={{maxWidth:960}}>
        <div className="auth-left">
          <Link to="/" style={{display:'flex',alignItems:'center',background:'rgba(255,255,255,.1)',borderRadius:10,padding:'6px 14px',gap:2,width:'fit-content',marginBottom:24}}>
            <span className="logo-2nd">2nd</span><span className="logo-tech">Tech</span>
          </Link>
          <h2>Create a new account!</h2>
          <p>Join Vietnam's largest tech trading community</p>
          <div className="auth-features">
            {[['fas fa-gift','Exclusive member benefits'],['fas fa-history','Track order history'],['fas fa-bell','New product notifications'],['fas fa-star','Earn points for rewards']].map(([ic,t])=>(<div key={t} className="auth-feature"><i className={ic}/> {t}</div>))}
          </div>
        </div>
        <div className="auth-right">
          <h3>Register</h3>
          <p className="auth-subtitle">Fill in the information to create a free account</p>
          <form onSubmit={handleSubmit}>
            <div className="form-row-2">
              <div className="form-group"><label className="form-label">Full Name</label>
                <div className="input-wrap"><i className="input-icon fas fa-id-card"/><input className="form-control" placeholder="John Doe" {...f('full_name')}/></div></div>
              <div className="form-group"><label className="form-label">Phone Number</label>
                <div className="input-wrap"><i className="input-icon fas fa-phone"/><input className="form-control" placeholder="0123456789" {...f('phone')}/></div></div>
            </div>
            <div className="form-group"><label className="form-label">Username <span className="req">*</span></label>
              <div className="input-wrap"><i className="input-icon fas fa-user"/><input className="form-control" placeholder="At least 4 characters" required {...f('username')}/></div></div>
            <div className="form-group"><label className="form-label">Email <span className="req">*</span></label>
              <div className="input-wrap"><i className="input-icon fas fa-envelope"/><input className="form-control" type="email" placeholder="email@example.com" required {...f('email')}/></div></div>
            <div className="form-row-2">
              <div className="form-group"><label className="form-label">Password <span className="req">*</span></label>
                <div className="input-wrap"><i className="input-icon fas fa-lock"/>
                  <input className="form-control" type={showPw?'text':'password'} placeholder="Minimum 6 characters" required {...f('password')}/>
                  <EyeToggle show={showPw} onToggle={()=>setShowPw(v=>!v)}/></div></div>
              <div className="form-group"><label className="form-label">Confirm Password <span className="req">*</span></label>
                <div className="input-wrap"><i className="input-icon fas fa-lock"/><input className="form-control" type={showPw?'text':'password'} placeholder="Re-enter" required {...f('confirm_password')}/></div></div>
            </div>
            <button type="submit" className="btn btn-primary w-full" style={{padding:'12px',marginBottom:16}} disabled={loading}>
              {loading?'Creating account...':<><i className="fas fa-user-plus"/> Create Account</>}
            </button>
          </form>
          <div className="auth-divider"><span>or</span></div>
          <p className="auth-switch">Already have an account? <Link to="/login">Login</Link></p>
        </div>
      </div>
    </div>
  )
}

export default Login
