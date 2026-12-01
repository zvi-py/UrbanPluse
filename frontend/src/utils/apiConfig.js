/**
 * Resolves the backend API base URL across environments:
 * 1. Explicit VITE_API_BASE_URL override when provided at build time.
 * 2. Standalone Vite dev/preview (ports 5173 / 4173) -> local FastAPI on port 8000.
 * 3. Vercel production & `vercel dev` -> same-origin `/api` rewrite prefix.
 */
export function getApiBase() {
  const override = import.meta.env.VITE_API_BASE_URL
  if (override) {
    return override.replace(/\/+$/, '')
  }
  if (typeof window !== 'undefined') {
    const { hostname, port } = window.location
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1'
    if (isLocalhost && (port === '5173' || port === '4173')) {
      return 'http://localhost:8000'
    }
  }
  return '/api'
}

export const API_BASE = getApiBase()
