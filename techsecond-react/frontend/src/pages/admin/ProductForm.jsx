import { useState, useEffect } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import api from '../../utils/api'
import toast from 'react-hot-toast'

export default function ProductForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [categories, setCategories] = useState([])
  const [specs, setSpecs] = useState([{ key:'', val:'' }])
  const [form, setForm] = useState({
    name:'', description:'', price:'', original_price:'',
    category_id:'', brand:'', model_name:'', condition_grade:'good',
    stock:1, images:[], is_featured:false, is_active:true
  })

  useEffect(() => {
    api.get('/categories').then(r=>setCategories(r.data)).catch(()=>{})
    if (isEdit) {
      api.get(`/admin/products?page=1&per_page=1000`).then(r => {
        const p = r.data.products.find(x=>x.id===+id)
        if (p) {
          setForm({ name:p.name||'', description:p.description||'', price:p.price||'', original_price:p.original_price||'',
            category_id:p.category_id||'', brand:p.brand||'', model_name:p.model_name||'',
            condition_grade:p.condition_grade||'good', stock:p.stock||1,
            images: Array.isArray(p.images)?p.images:[], is_featured:!!p.is_featured, is_active:p.is_active!==false })
          const s = (typeof p.specs==='object' && p.specs) ? Object.entries(p.specs).map(([key,val])=>({key,val})) : []
          setSpecs(s.length ? s : [{ key:'', val:'' }])
        }
      }).catch(()=>{}).finally(()=>setLoading(false))
    }
  }, [id])

  const f = k => ({ value: form[k], onChange: e => setForm(p=>({...p,[k]:e.target.value})) })

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files)
    for (const file of files) {
      const fd = new FormData(); fd.append('file', file); fd.append('folder', 'products')
      try {
        const { data } = await api.post('/upload', fd, { headers:{'Content-Type':'multipart/form-data'} })
        setForm(p=>({...p, images:[...p.images, data.path]}))
        toast.success('Image uploaded successfully!')
      } catch { toast.error('Image upload failed') }
    }
  }

  const removeImage = (idx) => setForm(p=>({...p, images:p.images.filter((_,i)=>i!==idx)}))
  const addSpec = () => setSpecs(p=>[...p,{key:'',val:''}])
  const removeSpec = (i) => setSpecs(p=>p.filter((_,j)=>j!==i))
  const updateSpec = (i,k,v) => setSpecs(p=>p.map((s,j)=>j===i?{...s,[k]:v}:s))

  const handleSubmit = async e => {
    e.preventDefault()
    if (!form.name || !form.price) { toast.error('Please fill in all required fields!'); return }
    setSaving(true)
    const specsObj = {}
    specs.forEach(s=>{ if(s.key.trim()) specsObj[s.key.trim()]=s.val.trim() })
    const payload = { ...form, price:+form.price, original_price:+form.original_price||null, category_id:+form.category_id||null, stock:+form.stock||0, specs:specsObj }
    try {
      if (isEdit) await api.put(`/admin/products/${id}`, payload)
      else await api.post('/admin/products', payload)
      toast.success(isEdit ? 'Product updated successfully!' : 'Product added successfully!')
      navigate('/admin/products')
    } catch(e) { toast.error(e.response?.data?.error || 'Failed to save product') }
    finally { setSaving(false) }
  }

  if (loading) return <div className="loading-wrap"><div className="spinner"/></div>

  return (<>
    <div className="page-header">
      <h1 className="page-title"><i className={`fas fa-${isEdit?'edit':'plus-circle'}`}/> {isEdit ? 'Edit Product' : 'Add New Product'}</h1>
      <div style={{display:'flex',gap:10}}>
        {isEdit && <a href={`/products/${id}`} target="_blank" className="btn btn-secondary btn-sm"><i className="fas fa-eye"/> View</a>}
        <Link to="/admin/products" className="btn btn-secondary btn-sm"><i className="fas fa-arrow-left"/> Back</Link>
      </div>
    </div>
    <form onSubmit={handleSubmit}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 320px',gap:20,alignItems:'start'}}>
        <div>
          {/* Basic info */}
          <div className="admin-card" style={{marginBottom:16}}>
            <div className="admin-card-header"><h3>Basic Information</h3></div>
            <div style={{padding:18}}>
              <div style={{marginBottom:14}}>
                <label className="form-label" style={{fontSize:'.8rem'}}>Product Name <span style={{color:'var(--red)'}}>*</span></label>
                <input className="admin-input" required {...f('name')} placeholder="E.g: iPhone 14 Pro Max 256GB"/>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:14}}>
                <div><label className="form-label" style={{fontSize:'.8rem'}}>Brand</label>
                  <input className="admin-input" placeholder="Apple, Samsung..." {...f('brand')}/></div>
                <div><label className="form-label" style={{fontSize:'.8rem'}}>Model</label>
                  <input className="admin-input" placeholder="iPhone 14 Pro..." {...f('model_name')}/></div>
              </div>
              <div>
                <label className="form-label" style={{fontSize:'.8rem'}}>Product Description</label>
                <textarea className="admin-input" rows={5} style={{resize:'vertical'}} {...f('description')} placeholder="Detailed product description..."/>
              </div>
            </div>
          </div>

          {/* Images */}
          <div className="admin-card" style={{marginBottom:16}}>
            <div className="admin-card-header"><h3>Images</h3></div>
            <div style={{padding:18}}>
              {form.images.length > 0 && (
                <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}>
                  {form.images.map((img,i)=>(
                    <div key={i} style={{position:'relative',width:80,height:80}}>
                      <img src={`/${img}`} style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:8,border:'1px solid var(--gray-200)'}} onError={e=>e.target.src='/no-image.jpg'} alt=""/>
                      <button type="button" onClick={()=>removeImage(i)} style={{position:'absolute',top:-6,right:-6,width:20,height:20,borderRadius:'50%',background:'var(--red)',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'.65rem',cursor:'pointer'}}>×</button>
                    </div>
                  ))}
                </div>
              )}
              <label style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',border:'2px dashed var(--gray-300)',borderRadius:'var(--radius)',padding:28,cursor:'pointer',transition:'all .2s',background:'var(--gray-100)'}}>
                <i className="fas fa-cloud-upload-alt" style={{fontSize:'1.8rem',color:'var(--gray-400)',marginBottom:8}}/>
                <p style={{fontSize:'.85rem',color:'var(--text-sub)',marginBottom:4}}>Drag & drop or click to select images</p>
                <small style={{fontSize:'.75rem',color:'var(--gray-400)'}}>PNG, JPG, WEBP — max 5MB per image</small>
                <input type="file" multiple accept="image/*" style={{display:'none'}} onChange={handleImageUpload}/>
              </label>
            </div>
          </div>

          {/* Specs */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Technical Specifications</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addSpec}><i className="fas fa-plus"/> Add</button>
            </div>
            <div style={{padding:18}}>
              {specs.map((s,i)=>(
                <div key={i} style={{display:'grid',gridTemplateColumns:'1fr 1fr 32px',gap:8,marginBottom:8,alignItems:'center'}}>
                  <input className="admin-input" placeholder="E.g: RAM" value={s.key} onChange={e=>updateSpec(i,'key',e.target.value)}/>
                  <input className="admin-input" placeholder="E.g: 8GB" value={s.val} onChange={e=>updateSpec(i,'val',e.target.value)}/>
                  <button type="button" onClick={()=>removeSpec(i)} style={{width:28,height:28,borderRadius:6,background:'rgba(239,68,68,.1)',color:'var(--red)',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer'}}>×</button>
                </div>
              ))}
              <button type="button" className="btn btn-secondary btn-sm" onClick={addSpec}><i className="fas fa-plus"/> Add Specification</button>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div>
          <div className="admin-card" style={{marginBottom:16}}>
            <div className="admin-card-header"><h3>Price & Inventory</h3></div>
            <div style={{padding:18}}>
              <div style={{marginBottom:14}}>
                <label className="form-label" style={{fontSize:'.8rem'}}>Selling Price (₫) <span style={{color:'var(--red)'}}>*</span></label>
                <input className="admin-input" type="number" min={0} required {...f('price')} placeholder="22500000"/>
              </div>
              <div style={{marginBottom:14}}>
                <label className="form-label" style={{fontSize:'.8rem'}}>Original Price (₫)</label>
                <input className="admin-input" type="number" min={0} {...f('original_price')} placeholder="28000000"/>
              </div>
              <div>
                <label className="form-label" style={{fontSize:'.8rem'}}>Stock Quantity</label>
                <input className="admin-input" type="number" min={0} {...f('stock')}/>
              </div>
            </div>
          </div>

          <div className="admin-card" style={{marginBottom:16}}>
            <div className="admin-card-header"><h3>Classification</h3></div>
            <div style={{padding:18}}>
              <div style={{marginBottom:14}}>
                <label className="form-label" style={{fontSize:'.8rem'}}>Category</label>
                <select className="admin-select" value={form.category_id} onChange={e=>setForm(p=>({...p,category_id:e.target.value}))}>
                  <option value="">-- Select Category --</option>
                  {categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label" style={{fontSize:'.8rem'}}>Condition</label>
                <select className="admin-select" value={form.condition_grade} onChange={e=>setForm(p=>({...p,condition_grade:e.target.value}))}>
                  <option value="like_new">Like New (98–99%)</option>
                  <option value="good">Good (95–97%)</option>
                  <option value="fair">Fair (90–95%)</option>
                  <option value="acceptable">Acceptable</option>
                </select>
              </div>
            </div>
          </div>

          <div className="admin-card" style={{marginBottom:16}}>
            <div className="admin-card-header"><h3>Display</h3></div>
            <div style={{padding:18}}>
              {[['is_featured','Featured Product'],['is_active','Display Product']].map(([k,l])=>
                <label key={k} className="toggle-wrap" style={{display:'flex',alignItems:'center',gap:10,cursor:'pointer',padding:'8px 0',borderBottom:'1px solid var(--gray-100)'}}>
                  <input type="checkbox" checked={form[k]} onChange={e=>setForm(p=>({...p,[k]:e.target.checked}))} style={{display:'none'}}/>
                  <div style={{width:40,height:22,background:form[k]?'var(--blue)':'var(--gray-200)',borderRadius:50,position:'relative',flexShrink:0,transition:'all .2s'}}>
                    <div style={{position:'absolute',left:form[k]?'calc(100% - 19px)':3,top:3,width:16,height:16,background:'#fff',borderRadius:'50%',transition:'all .2s'}}/>
                  </div>
                  <span style={{fontSize:'.87rem'}}>{l}</span>
                </label>
              )}
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-full btn-lg" disabled={saving}>
            {saving ? 'Saving...' : <><i className={`fas fa-${isEdit?'save':'plus'}`}/> {isEdit ? 'Save Changes' : 'Add Product'}</>}
          </button>
        </div>
      </div>
    </form>
  </>)
}