import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { PageLayout, Breadcrumb } from '../components/Layout'
import api from '../utils/api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function Sell() {
  const { user } = useAuth()
  const [form, setForm] = useState({
    product_name:'', brand:'', model_name:'', condition_desc:'',
    expected_price:'', contact_name: user?.full_name||'',
    contact_phone: user?.phone||'', contact_email: user?.email||'',
    bank_name:'', bank_account_number:'', bank_account_holder:'',
    images:[]
  })
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    if (form.images.length + files.length > 5) {
      toast.error('Maximum 5 images allowed'); return
    }
    setUploading(true)
    try {
      for (const file of files) {
        const fd = new FormData()
        fd.append('file', file)
        fd.append('folder', 'sell-requests')
        const { data } = await api.post('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
        setForm(p => ({ ...p, images: [...p.images, data.path] }))
      }
    } catch { toast.error('Image upload failed') }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = '' }
  }

  const removeImage = (idx) => {
    setForm(p => ({ ...p, images: p.images.filter((_, i) => i !== idx) }))
  }

  const f = k => ({ value: form[k], onChange: e => setForm(p=>({...p,[k]:e.target.value})) })

  const handleSubmit = async e => {
    e.preventDefault()
    if (!form.product_name || !form.contact_phone) { toast.error('Please fill in all required fields!'); return }
    setSubmitting(true)
    try {
      await api.post('/sell-requests', form)
      setSuccess(true)
    } catch(e) { toast.error(e.response?.data?.error||'Failed to submit request') }
    finally { setSubmitting(false) }
  }

  return (
    <PageLayout>
      <Breadcrumb items={[{label:'Sell'}]}/>
      <div className="container" style={{padding:'36px 20px'}}>
        {success ? (
          <div style={{maxWidth:580,margin:'0 auto',textAlign:'center',padding:'50px 20px'}}>
            <div style={{width:72,height:72,background:'var(--green)',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 16px',fontSize:'2rem',color:'#fff'}}>
              <i className="fas fa-check"/>
            </div>
            <h2 style={{fontFamily:"'Lexend',sans-serif",fontWeight:800,marginBottom:8}}>Request submitted successfully!</h2>
            <p style={{color:'var(--text-sub)',marginBottom:24}}>We will contact you within 24 hours for valuation and consultation.</p>
            <div style={{display:'flex',gap:12,justifyContent:'center',flexWrap:'wrap'}}>
              <button className="btn btn-primary" onClick={()=>setSuccess(false)}><i className="fas fa-plus"/> Submit another request</button>
              <Link to="/" className="btn btn-secondary">Back to home</Link>
            </div>
          </div>
        ) : (
          <div className="sell-layout">
            <div className="sell-form-card">
              <h2 style={{fontFamily:"'Lexend',sans-serif",fontWeight:800,marginBottom:6}}>
                <i className="fas fa-hand-holding-usd" style={{color:'var(--blue)',marginRight:8}}/>Sell Your Device
              </h2>
              <p style={{color:'var(--text-sub)',marginBottom:24}}>Fill in the details below, and we will contact you for valuation and buyback.</p>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Product Name <span className="req">*</span></label>
                  <div className="input-wrap"><i className="input-icon fas fa-box"/>
                    <input className="form-control" placeholder="e.g. iPhone 13 Pro Max" required {...f('product_name')}/>
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Brand</label>
                    <div className="input-wrap"><i className="input-icon fas fa-industry"/>
                      <input className="form-control" placeholder="Apple, Samsung..." {...f('brand')}/></div></div>
                  <div className="form-group"><label className="form-label">Model</label>
                    <div className="input-wrap"><i className="input-icon fas fa-tag"/>
                      <input className="form-control" placeholder="iPhone 13 PM 256GB" {...f('model_name')}/></div></div>
                </div>
                <div className="form-group">
                  <label className="form-label">Device Condition Description</label>
                  <textarea className="form-control no-icon" rows={3} style={{padding:'10px 12px',resize:'vertical'}}
                    placeholder="Cosmetic condition, battery health, warranty status..." {...f('condition_desc')}/>
                </div>
                <div className="form-group">
                  <label className="form-label">Expected Price (₫)</label>
                  <div className="input-wrap"><i className="input-icon fas fa-money-bill"/>
                    <input className="form-control" type="number" placeholder="Leave blank if negotiable" {...f('expected_price')}/>
                  </div>
                </div>

                {/* Image Upload */}
                <div className="form-group">
                  <label className="form-label">Device Images <span style={{fontSize:'.78rem',color:'var(--text-sub)',fontWeight:400}}>(up to 5 photos)</span></label>
                  <div
                    style={{border:'2px dashed var(--gray-300)',borderRadius:'var(--radius)',padding:20,textAlign:'center',cursor:'pointer',background:'var(--gray-50)',transition:'all .2s'}}
                    onClick={()=>fileRef.current?.click()}
                    onDragOver={e=>{e.preventDefault();e.currentTarget.style.borderColor='var(--blue)';e.currentTarget.style.background='#eff6ff'}}
                    onDragLeave={e=>{e.currentTarget.style.borderColor='var(--gray-300)';e.currentTarget.style.background='var(--gray-50)'}}
                    onDrop={e=>{e.preventDefault();e.currentTarget.style.borderColor='var(--gray-300)';e.currentTarget.style.background='var(--gray-50)';const dt=new DataTransfer();Array.from(e.dataTransfer.files).forEach(f=>dt.items.add(f));fileRef.current.files=dt.files;handleImageUpload({target:{files:e.dataTransfer.files}})}}
                  >
                    <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={handleImageUpload}/>
                    {uploading ? (
                      <><div className="spinner" style={{margin:'0 auto 8px',width:28,height:28}}/><p style={{fontSize:'.85rem',color:'var(--text-sub)'}}>Uploading...</p></>
                    ) : (
                      <><i className="fas fa-cloud-upload-alt" style={{fontSize:'2rem',color:'var(--blue)',marginBottom:8,display:'block'}}/>
                        <p style={{fontWeight:600,fontSize:'.88rem',marginBottom:4}}>Click or drag images here</p>
                        <p style={{fontSize:'.78rem',color:'var(--text-sub)'}}>JPG, PNG, GIF, WebP · Max 5 images</p>
                      </>
                    )}
                  </div>
                  {form.images.length > 0 && (
                    <div style={{display:'flex',gap:10,marginTop:12,flexWrap:'wrap'}}>
                      {form.images.map((img,i)=>(
                        <div key={i} style={{position:'relative',width:80,height:80,borderRadius:8,overflow:'hidden',border:'2px solid var(--gray-200)'}}>
                          <img src={`/${img}`} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                          <button type="button" onClick={()=>removeImage(i)} style={{position:'absolute',top:2,right:2,width:22,height:22,borderRadius:'50%',background:'rgba(0,0,0,.6)',color:'#fff',border:'none',cursor:'pointer',fontSize:'.7rem',display:'flex',alignItems:'center',justifyContent:'center'}}>
                            <i className="fas fa-times"/>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <h4 style={{fontFamily:"'Lexend',sans-serif",fontWeight:700,margin:'20px 0 12px',paddingTop:16,borderTop:'1px solid var(--gray-200)'}}>Contact Information</h4>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Full Name <span className="req">*</span></label>
                    <div className="input-wrap"><i className="input-icon fas fa-user"/>
                      <input className="form-control" placeholder="John Doe" required {...f('contact_name')}/></div></div>
                  <div className="form-group"><label className="form-label">Phone Number <span className="req">*</span></label>
                    <div className="input-wrap"><i className="input-icon fas fa-phone"/>
                      <input className="form-control" placeholder="0987654321" required {...f('contact_phone')}/></div></div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <div className="input-wrap"><i className="input-icon fas fa-envelope"/>
                    <input className="form-control" type="email" placeholder="email@example.com" {...f('contact_email')}/>
                  </div>
                </div>
                <h4 style={{fontFamily:"'Lexend',sans-serif",fontWeight:700,margin:'20px 0 12px',paddingTop:16,borderTop:'1px solid var(--gray-200)'}}>Bank Account Information</h4>
                <p style={{color:'var(--text-sub)',fontSize:'.82rem',marginBottom:14}}>For receiving payment when your device is sold</p>
                <div className="form-group">
                  <label className="form-label">Bank Name</label>
                  <div className="input-wrap"><i className="input-icon fas fa-university"/>
                    <input className="form-control" placeholder="e.g. Vietcombank, MB Bank, ACB..." {...f('bank_name')}/>
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Account Number</label>
                    <div className="input-wrap"><i className="input-icon fas fa-credit-card"/>
                      <input className="form-control" placeholder="1234567890" {...f('bank_account_number')}/></div></div>
                  <div className="form-group"><label className="form-label">Account Holder Name</label>
                    <div className="input-wrap"><i className="input-icon fas fa-id-card"/>
                      <input className="form-control" placeholder="NGUYEN VAN A" {...f('bank_account_holder')}/></div></div>
                </div>
                <button type="submit" className="btn btn-primary btn-lg w-full" disabled={submitting}>
                  {submitting?'Submitting...':<><i className="fas fa-paper-plane"/> Submit Sell Request</>}
                </button>
              </form>
            </div>

            <div className="sell-info-card">
              <h3><i className="fas fa-info-circle" style={{marginRight:8}}/>Buyback Process</h3>
              {[['Submit information','Fill out the form to register'],['Get a quote','We contact you within 24h'],['Device inspection','Bring your device to our nearest store'],['Receive payment','Cash or bank transfer']].map(([t,d],i)=>(
                <div key={t} className="sell-step">
                  <div className="sell-step-num">{i+1}</div>
                  <div className="sell-step-text"><strong>{t}</strong><span>{d}</span></div>
                </div>
              ))}
              <div style={{background:'rgba(255,255,255,.08)',borderRadius:'var(--radius)',padding:16,marginTop:20}}>
                <p style={{fontSize:'.85rem',color:'rgba(255,255,255,.8)',marginBottom:8}}>Or call directly:</p>
                <a href="tel:0795507777" style={{color:'var(--cyan)',fontWeight:700,fontSize:'1rem'}}>0795 507 777</a>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  )
}
