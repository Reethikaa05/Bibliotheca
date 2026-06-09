import axios from 'axios'

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 15000
})

api.interceptors.response.use(
  res => res.data,
  err => Promise.reject(new Error(err.response?.data?.error || err.message))
)

// ── Books ─────────────────────────────────────────────────────
export const getBooks       = (params = {}) => api.get('/books', { params })
export const getBook        = (id)          => api.get(`/books/${id}`)
export const getBookStats   = ()            => api.get('/books/stats')
export const createBook     = (data)        => api.post('/books', data)
export const updateBook     = (id, data)    => api.put(`/books/${id}`, data)
export const deleteBook     = (id)          => api.delete(`/books/${id}`)
export const rateBook       = (id, rating)  => api.post(`/books/${id}/rate`, { rating })

// ── Members ───────────────────────────────────────────────────
export const getMembers     = (params = {}) => api.get('/members', { params })
export const getMember      = (id)          => api.get(`/members/${id}`)
export const createMember   = (data)        => api.post('/members', data)
export const updateMember   = (id, data)    => api.put(`/members/${id}`, data)
export const deleteMember   = (id)          => api.delete(`/members/${id}`)

// ── Borrows ───────────────────────────────────────────────────
export const getBorrows     = (params = {}) => api.get('/borrows', { params })
export const createBorrow   = (data)        => api.post('/borrows', data)
export const returnBook     = (id)          => api.patch(`/borrows/${id}/return`)
export const renewBook      = (id)          => api.patch(`/borrows/${id}/renew`)
