export const getToken = () => localStorage.getItem('ac_token')
export const setToken = (t) => localStorage.setItem('ac_token', t)
export const clearToken = () => localStorage.removeItem('ac_token')
export const isLoggedIn = () => !!getToken()
