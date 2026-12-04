/**
 * Resolves the backend API base URL across environments:
 * 1. Explicit VITE_API_BASE_URL override when provided at build time.
 * 2. Standalone Vite dev/preview (ports 5173 / 4173) -> local FastAPI on port 8000.
 * 3. Vercel production & `vercel dev` -> same-origin `/api` rewrite prefix.
 */
export function getApiBase() {
  const override = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_API_BASE_URL : ''
  if (override) {
    return override.replace(/\/+$/, '')
  }
  if (typeof window !== 'undefined') {
    const { hostname, port, protocol } = window.location
    if (port === '5173' || port === '4173') {
      const apiHost = hostname === 'localhost' || hostname === '127.0.0.1' ? 'localhost' : hostname
      return `${protocol}//${apiHost}:8000`
    }
  }
  return '/api'
}

export function hasBackendApi() {
  if (typeof window === 'undefined') return false
  return true
}

export const API_BASE = getApiBase()
