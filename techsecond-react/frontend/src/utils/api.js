import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

export const formatPrice = (n) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n)

export const conditionLabel = (grade) => ({
  like_new: { label: 'Like New', cls: 'badge-success' },
  good:     { label: 'Good',    cls: 'badge-primary' },
  fair:     { label: 'Fair',    cls: 'badge-warning' },
  acceptable:{ label:'Acceptable',cls:'badge-secondary'},
}[grade] || { label: 'N/A', cls: 'badge-secondary' })

export const orderStatusLabel = (s) => ({
  pending:   { label: 'Pending', cls: 'badge-warning' },
  confirmed: { label: 'Confirmed',  cls: 'badge-info' },
  shipping:  { label: 'Shipping',    cls: 'badge-primary' },
  delivered: { label: 'Delivered',      cls: 'badge-success' },
  cancelled: { label: 'Cancelled',       cls: 'badge-danger' },
  returned:  { label: 'Returned',       cls: 'badge-secondary' },
}[s] || { label: s, cls: 'badge-secondary' })

export const sellStatusLabel = (s) => ({
  pending:   { label: 'Pending',    cls: 'badge-warning' },
  reviewing: { label: 'Reviewing',     cls: 'badge-info' },
  approved:  { label: 'Approved',     cls: 'badge-success' },
  rejected:  { label: 'Rejected',      cls: 'badge-danger' },
  paid:      { label: 'Paid',          cls: 'badge-success' },
}[s] || { label: s, cls: 'badge-secondary' })

export const firstImage = (images) =>
  Array.isArray(images) && images.length ? `/${images[0]}` : '/no-image.jpg'
