import React from 'react'
import ReactDOM from 'react-dom/client'
import 'leaflet/dist/leaflet.css'
import './tokens/theme.css'
import App from './App.jsx'

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || String(error) }
  }

  componentDidCatch(error, errorInfo) {
    console.error('UrbanPulse UI ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            backgroundColor: '#FFFFFF',
            color: '#111827',
            textAlign: 'center',
          }}
        >
          <h1 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '8px', color: '#930400' }}>
            UrbanPulse Belagavi Mesh — Recovery Mode
          </h1>
          <p style={{ fontSize: '13.5px', color: '#4B5563', maxWidth: '480px', marginBottom: '16px' }}>
            {this.state.errorMessage || 'An unexpected rendering issue occurred.'}
          </p>
          <button
            onClick={() => {
              try {
                localStorage.clear()
              } catch {}
              window.location.reload()
            }}
            style={{
              padding: '10px 20px',
              borderRadius: '999px',
              border: 'none',
              backgroundColor: '#930400',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Reset Local Cache &amp; Reload
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>,
)
