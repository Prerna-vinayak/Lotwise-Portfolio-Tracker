import axios from 'axios'

// Default backend URL - adjust if needed.
// export const api = axios.create({
//     baseURL: 'http://localhost:5000',
//     headers: { 'Content-Type': 'application/json' }
// })

// Helper that uses the Vite proxy if you prefer the `/api` prefix:
export const apiUsingProxy = axios.create({
    baseURL: '/api',
    headers: { 'Content-Type': 'application/json' }
})

// Use proxy by default to avoid CORS
export { apiUsingProxy as api }