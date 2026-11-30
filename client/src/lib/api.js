import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/ac'
})

api.interceptors.request.use(config => {
  const token = localStorage.getItem('ac_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('ac_token')
      window.location.href = '/admin/login'
    }
    return Promise.reject(err)
  }
)

export default api
