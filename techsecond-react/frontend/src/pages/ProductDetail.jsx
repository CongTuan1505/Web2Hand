import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { PageLayout, Breadcrumb, ProductCard, LoadingSpinner } from '../components/Layout'
import api, { formatPrice, conditionLabel, firstImage } from '../utils/api'
import { useCart } from '../context/CartContext'
import toast from 'react-hot-toast'

export default function ProductDetail() {
  const { slug } = useParams()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [mainImg, setMainImg] = useState(0)
  const [activeTab, setActiveTab] = useState('description')
  const [imgZoom, setImgZoom] = useState(false)
  const { addToCart } = useCart()
  const navigate = useNavigate()

  useEffect(() => {
    setLoading(true)
    setError('')
    api.get(`/products/${slug}`)
      .then(r => {
        const p = r.data
        if (!p || typeof p !== 'object' || Array.isArray(p) || !p.name) {
          throw new Error('Invalid product payload')
        }
        setProduct(p)
        setMainImg(0)
      })
      .catch((e) => {
        setProduct(null)
        setError(
          e.response?.data?.error ||
          e.message ||
          'Failed to load product. It may have been removed or is temporarily unavailable.'
        )
      })
      .finally(() => setLoading(false))
  }, [slug])

  // Scroll to top when slug changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [slug])

  if (loading) return <PageLayout><LoadingSpinner/></PageLayout>
  if (!product) {
    return (
      <PageLayout>
        <Breadcrumb items={[{ label: 'Product' }]} />
        <div className="container">
          <div className="empty-state" style={{ padding: '80px 20px' }}>
            <i className="fas fa-box-open" />
            <h3>Product not available</h3>
            <p>{error || 'This product could not be loaded.'}</p>
            <button className="btn btn-primary" onClick={() => navigate('/products')}>
              <i className="fas fa-arrow-left" /> Back to Products
            </button>
          </div>
        </div>
      </PageLayout>
    )
  }

  // Safe destructuring — guard against null values from API
  const name = product.name || ''
  const price = product.price || 0
  const original_price = product.original_price || 0
  const images = Array.isArray(product.images) ? product.images : []
  const specs = (product.specs && typeof product.specs === 'object' && !Array.isArray(product.specs)) ? product.specs : {}
  const stock = product.stock != null ? Number(product.stock) : 0
  const description = product.description || ''
  const condition_grade = product.condition_grade || ''
  const brand = product.brand || ''
  const is_featured = product.is_featured
  const related = Array.isArray(product.related) ? product.related : []
  const cat_name = product.cat_name || ''
  const cat_slug = product.cat_slug || ''
  const model_name = product.model_name || ''
  const views = product.views || 0
  const created_at = product.created_at || ''

  const disc = original_price && original_price > price ? Math.round((1 - price / original_price) * 100) : 0
  const cond = conditionLabel(condition_grade)
  const imgs = images.length > 0 ? images : ['no-image.jpg']

  const handleAdd = async () => {
    if (!localStorage.getItem('token')) { navigate('/login'); return }
    try { await addToCart(product.id); toast.success('Đã thêm vào giỏ hàng!') }
    catch (e) { toast.error(e.response?.data?.error || 'Có lỗi xảy ra') }
  }

  const handleBuyNow = async () => {
    if (!localStorage.getItem('token')) { navigate('/login'); return }
    try {
      await addToCart(product.id)
      navigate('/cart')
    } catch (e) { toast.error(e.response?.data?.error || 'Có lỗi xảy ra') }
  }

  const handlePrevImg = () => setMainImg(i => i > 0 ? i - 1 : imgs.length - 1)
  const handleNextImg = () => setMainImg(i => i < imgs.length - 1 ? i + 1 : 0)

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    try {
      return new Date(dateStr).toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' })
    } catch { return '' }
  }

  return (
    <PageLayout>
      <Breadcrumb items={[
        ...(cat_name ? [{ label: cat_name, href: `/products?category=${cat_slug}` }] : []),
        { label: name.length > 40 ? name.substring(0, 40) + '...' : name }
      ]}/>

      <div className="container">
        <div className="pd-wrapper">
          {/* ===== Gallery Section ===== */}
          <div className="pd-gallery">
            <div className="pd-gallery-main" onClick={() => setImgZoom(true)}>
              <img
                src={`/${imgs[mainImg]}`}
                alt={name}
                onError={e => e.target.src = '/no-image.jpg'}
              />
              {disc > 0 && (
                <div className="pd-discount-badge">
                  <i className="fas fa-tag" /> -{disc}%
                </div>
              )}
              {is_featured && (
                <div className="pd-hot-badge">
                  <i className="fas fa-fire" /> HOT
                </div>
              )}
              {imgs.length > 1 && (
                <>
                  <button className="pd-gallery-nav pd-gallery-prev" onClick={e => { e.stopPropagation(); handlePrevImg() }}>
                    <i className="fas fa-chevron-left" />
                  </button>
                  <button className="pd-gallery-nav pd-gallery-next" onClick={e => { e.stopPropagation(); handleNextImg() }}>
                    <i className="fas fa-chevron-right" />
                  </button>
                </>
              )}
              <div className="pd-img-counter">{mainImg + 1} / {imgs.length}</div>
            </div>
            {imgs.length > 1 && (
              <div className="pd-thumbs">
                {imgs.map((img, i) => (
                  <div
                    key={i}
                    className={`pd-thumb${i === mainImg ? ' active' : ''}`}
                    onClick={() => setMainImg(i)}
                  >
                    <img src={`/${img}`} alt="" onError={e => e.target.src = '/no-image.jpg'} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ===== Info Section ===== */}
          <div className="pd-info">
            {/* Badges */}
            <div className="pd-badges">
              <span className={`badge ${cond.cls}`}>{cond.label}</span>
              {brand && <span className="badge badge-secondary">{brand}</span>}
              {is_featured && <span className="badge badge-warning"><i className="fas fa-fire"/> HOT</span>}
              {disc > 0 && <span className="badge badge-danger">-{disc}%</span>}
            </div>

            {/* Title */}
            <h1 className="pd-title">{name}</h1>

            {/* Meta info */}
            <div className="pd-meta-row">
              {views > 0 && (
                <span className="pd-meta-item">
                  <i className="fas fa-eye" /> {views.toLocaleString()} lượt xem
                </span>
              )}
              {created_at && (
                <span className="pd-meta-item">
                  <i className="fas fa-calendar-alt" /> {formatDate(created_at)}
                </span>
              )}
              {model_name && (
                <span className="pd-meta-item">
                  <i className="fas fa-microchip" /> {model_name}
                </span>
              )}
            </div>

            {/* Price */}
            <div className="pd-price-card">
              <div className="pd-price-main">{formatPrice(price)}</div>
              {original_price > 0 && original_price > price && (
                <div className="pd-price-details">
                  <span className="pd-price-old">
                    <i className="fas fa-tag" /> Giá gốc: <s>{formatPrice(original_price)}</s>
                  </span>
                  {disc > 0 && (
                    <span className="pd-price-save">
                      <i className="fas fa-piggy-bank" /> Tiết kiệm: {formatPrice(original_price - price)}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Stock status */}
            <div className={`pd-stock-bar ${stock > 0 ? 'in-stock' : 'out-stock'}`}>
              {stock > 0 ? (
                <>
                  <i className="fas fa-check-circle" />
                  <span>Còn hàng ({stock} sản phẩm)</span>
                </>
              ) : (
                <>
                  <i className="fas fa-times-circle" />
                  <span>Hết hàng</span>
                </>
              )}
            </div>

            {/* Quick specs preview */}
            {Object.keys(specs).length > 0 && (
              <div className="pd-quick-specs">
                <h4><i className="fas fa-list-ul" /> Thông số nổi bật</h4>
                <div className="pd-specs-grid">
                  {Object.entries(specs).slice(0, 6).map(([k, v]) => (
                    <div key={k} className="pd-spec-item">
                      <span className="pd-spec-label">{k}</span>
                      <span className="pd-spec-value">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="pd-actions">
              <button
                className="btn btn-primary btn-lg pd-btn-cart"
                onClick={handleAdd}
                disabled={stock === 0}
              >
                <i className="fas fa-cart-plus" />
                <span>Thêm vào giỏ</span>
              </button>
              <button
                className="btn btn-danger btn-lg pd-btn-buy"
                onClick={handleBuyNow}
                disabled={stock === 0}
              >
                <i className="fas fa-bolt" />
                <span>Mua ngay</span>
              </button>
            </div>

            {/* Trust signals */}
            <div className="pd-trust">
              {[
                ['fas fa-shield-alt', 'Bảo hành 3 tháng'],
                ['fas fa-undo', 'Đổi trả 7 ngày'],
                ['fas fa-truck', 'Giao hàng toàn quốc'],
                ['fas fa-credit-card', 'Thanh toán an toàn'],
              ].map(([ic, t]) => (
                <div key={t} className="pd-trust-item">
                  <i className={ic} /> {t}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ===== Detail Tabs ===== */}
        <div className="pd-tabs-section">
          <div className="pd-tabs-nav">
            <button
              className={`pd-tab-btn${activeTab === 'description' ? ' active' : ''}`}
              onClick={() => setActiveTab('description')}
            >
              <i className="fas fa-align-left" /> Mô tả sản phẩm
            </button>
            {Object.keys(specs).length > 0 && (
              <button
                className={`pd-tab-btn${activeTab === 'specs' ? ' active' : ''}`}
                onClick={() => setActiveTab('specs')}
              >
                <i className="fas fa-cogs" /> Thông số kỹ thuật
              </button>
            )}
            <button
              className={`pd-tab-btn${activeTab === 'policy' ? ' active' : ''}`}
              onClick={() => setActiveTab('policy')}
            >
              <i className="fas fa-shield-alt" /> Chính sách
            </button>
          </div>
          <div className="pd-tab-content">
            {activeTab === 'description' && (
              <div className="pd-description">
                {description ? (
                  <div style={{ whiteSpace: 'pre-line', lineHeight: 1.9, fontSize: '.92rem' }}>{description}</div>
                ) : (
                  <div className="pd-no-content">
                    <i className="fas fa-info-circle" />
                    <p>Sản phẩm chưa có mô tả chi tiết.</p>
                  </div>
                )}
              </div>
            )}
            {activeTab === 'specs' && (
              <div className="pd-specs-full">
                <table className="pd-specs-table">
                  <tbody>
                    {Object.entries(specs).map(([k, v]) => (
                      <tr key={k}>
                        <td className="pd-specs-key">{k}</td>
                        <td className="pd-specs-val">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {activeTab === 'policy' && (
              <div className="pd-policy">
                {[
                  {
                    icon: 'fas fa-shield-alt',
                    title: 'Chính sách bảo hành',
                    desc: 'Bảo hành 3 tháng cho tất cả sản phẩm. Bảo hành lỗi phần cứng, hỗ trợ kỹ thuật miễn phí.'
                  },
                  {
                    icon: 'fas fa-undo-alt',
                    title: 'Chính sách đổi trả',
                    desc: 'Đổi trả trong vòng 7 ngày nếu sản phẩm không đúng mô tả hoặc bị lỗi. Không mất phí đổi trả.'
                  },
                  {
                    icon: 'fas fa-truck',
                    title: 'Chính sách giao hàng',
                    desc: 'Giao hàng toàn quốc. Miễn phí giao hàng cho đơn trên 500.000đ. Thời gian giao 2-5 ngày tùy khu vực.'
                  },
                  {
                    icon: 'fas fa-credit-card',
                    title: 'Phương thức thanh toán',
                    desc: 'Hỗ trợ thanh toán khi nhận hàng (COD), chuyển khoản ngân hàng, ví điện tử.'
                  },
                ].map(p => (
                  <div key={p.title} className="pd-policy-item">
                    <div className="pd-policy-icon"><i className={p.icon} /></div>
                    <div>
                      <h4>{p.title}</h4>
                      <p>{p.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ===== Related Products ===== */}
        {related.length > 0 && (
          <div className="section" style={{ paddingTop: 10 }}>
            <div className="section-header">
              <h2 className="section-title">
                <i className="fas fa-layer-group" style={{ color: 'var(--blue)' }} />
                Sản phẩm liên quan
              </h2>
              {cat_slug && (
                <Link to={`/products?category=${cat_slug}`} className="view-all">
                  Xem tất cả <i className="fas fa-arrow-right" />
                </Link>
              )}
            </div>
            <div className="products-grid">
              {related.map(p => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onAddCart={id => addToCart(id).then(() => toast.success('Đã thêm!')).catch(() => navigate('/login'))}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ===== Image Zoom Modal ===== */}
      {imgZoom && (
        <div className="pd-zoom-overlay" onClick={() => setImgZoom(false)}>
          <div className="pd-zoom-content" onClick={e => e.stopPropagation()}>
            <button className="pd-zoom-close" onClick={() => setImgZoom(false)}>
              <i className="fas fa-times" />
            </button>
            <img
              src={`/${imgs[mainImg]}`}
              alt={name}
              onError={e => e.target.src = '/no-image.jpg'}
            />
            {imgs.length > 1 && (
              <>
                <button className="pd-zoom-nav pd-zoom-prev" onClick={handlePrevImg}>
                  <i className="fas fa-chevron-left" />
                </button>
                <button className="pd-zoom-nav pd-zoom-next" onClick={handleNextImg}>
                  <i className="fas fa-chevron-right" />
                </button>
                <div className="pd-zoom-counter">{mainImg + 1} / {imgs.length}</div>
              </>
            )}
          </div>
        </div>
      )}
    </PageLayout>
  )
}
