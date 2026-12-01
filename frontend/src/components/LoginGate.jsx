import React, { useState } from 'react'
import { Lock, Eye, EyeOff, ArrowRight, ShieldCheck, Sun, Moon, MapPin } from 'lucide-react'

/**
 * LoginGate.jsx
 * Clean Belagavi UrbanPulse access gate matching the platform's editorial theme.
 * Requires the configured access passcode to unlock the multi-agent dashboard.
 */

const ACCESS_CODE = 'ZSVH'

export default function LoginGate({ onUnlock, theme = 'light', onToggleTheme }) {
  const [passcode, setPasscode] = useState('')
  const [showPasscode, setShowPasscode] = useState(false)
  const [error, setError] = useState('')
  const [shaking, setShaking] = useState(false)

  const isLight = theme === 'light'

  const handleSubmit = (e) => {
    e.preventDefault()
    if (passcode.trim() === ACCESS_CODE) {
      setError('')
      onUnlock()
      return
    }
    setError('Invalid access passcode. Please try again.')
    setShaking(true)
    setTimeout(() => setShaking(false), 450)
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
        position: 'relative',
        overflow: 'hidden',
        transition: 'background-color 0.2s ease, color 0.2s ease',
      }}
    >
      {/* Top-right Theme Switcher */}
      {onToggleTheme && (
        <button
          type="button"
          onClick={onToggleTheme}
          title={`Switch to ${isLight ? 'Dark' : 'Light'} Mode`}
          style={{
            position: 'absolute',
            top: '20px',
            right: '24px',
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            border: '1px solid var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: 'var(--shadow-glass)',
          }}
        >
          {isLight ? <Moon size={15} /> : <Sun size={15} />}
        </button>
      )}

      {/* Centered Editorial Login Card */}
      <div
        style={{
          width: '100%',
          maxWidth: '430px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: '20px',
          padding: '36px 32px',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.12)',
          animation: shaking ? 'loginShake 0.4s ease' : 'fadeIn 0.25s ease',
        }}
      >
        {/* Brand Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                overflow: 'hidden',
                border: '1px solid var(--border-hairline)',
                backgroundColor: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src="/app-icon.png"
                alt="UrbanPulse"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '20px',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: 'var(--text-primary)',
                  lineHeight: 1.1,
                }}
              >
                URBANPULSE
              </div>
              <div
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  color: 'var(--text-dim)',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  marginTop: '2px',
                }}
              >
                Belagavi City Mesh
              </div>
            </div>
          </div>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 10px',
              borderRadius: '999px',
              backgroundColor: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              fontSize: '10.5px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
            }}
          >
            <MapPin size={11} color="var(--accent)" />
            Belagavi, KA
          </span>
        </div>

        {/* Title & Context */}
        <div style={{ marginBottom: '24px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '999px',
              backgroundColor: 'var(--accent-light)',
              color: 'var(--accent)',
              fontSize: '10.5px',
              fontWeight: 700,
              marginBottom: '10px',
            }}
          >
            <ShieldCheck size={12} />
            <span>SGBIT · AI &amp; Data Science Portal</span>
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '26px',
              fontWeight: 700,
              margin: '0 0 6px',
              color: 'var(--text-primary)',
              lineHeight: 1.2,
            }}
          >
            Sign in to UrbanPulse
          </h1>
          <p
            style={{
              fontSize: '13px',
              color: 'var(--text-secondary)',
              margin: 0,
              lineHeight: 1.5,
            }}
          >
            Enter the portal passcode to access Belagavi’s 4 autonomous urban agents, collegiate mesh, and live maps.
          </p>
        </div>

        {/* Mini Mascot Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '14px',
            padding: '10px 14px',
            borderRadius: '14px',
            backgroundColor: 'var(--bg-surface-raised)',
            border: '1px solid var(--border-hairline)',
            marginBottom: '22px',
          }}
        >
          {[
            { name: 'Rover', body: '/mascot-art/rover_body.png', eyes: '/mascot-art/rover_eyes.png' },
            { name: 'Scout', body: '/mascot-art/scout_body.png', eyes: '/mascot-art/scout_eyes.png' },
            { name: 'Scholar', body: '/mascot-art/scholar_body.png', eyes: '/mascot-art/scholar_eyes.png' },
            { name: 'Guardian', body: '/mascot-art/guardian_body.png', eyes: '/mascot-art/guardian_eyes.png' },
          ].map((m) => (
            <div
              key={m.name}
              title={m.name}
              style={{ position: 'relative', width: '40px', height: '40px' }}
            >
              <img
                src={m.body}
                alt={m.name}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
              <img
                src={m.eyes}
                alt=""
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  pointerEvents: 'none',
                }}
              />
            </div>
          ))}
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label
              htmlFor="urbanpulse-passcode"
              style={{
                display: 'block',
                fontSize: '11.5px',
                fontWeight: 700,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
                letterSpacing: '0.02em',
              }}
            >
              Access Passcode
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Lock
                size={15}
                style={{
                  position: 'absolute',
                  left: '14px',
                  color: 'var(--text-dim)',
                  pointerEvents: 'none',
                }}
              />
              <input
                id="urbanpulse-passcode"
                type={showPasscode ? 'text' : 'password'}
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Enter access passcode"
                autoFocus
                autoComplete="current-password"
                style={{
                  width: '100%',
                  padding: '11px 42px 11px 38px',
                  borderRadius: '12px',
                  border: error ? '1.5px solid #DC2626' : '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  fontWeight: 600,
                  letterSpacing: showPasscode ? '0.08em' : '0.18em',
                  outline: 'none',
                  fontFamily: 'inherit',
                  boxSizing: 'border-box',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                style={{
                  position: 'absolute',
                  right: '10px',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-dim)',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {showPasscode ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {error && (
              <div
                role="alert"
                style={{
                  marginTop: '6px',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#DC2626',
                }}
              >
                {error}
              </div>
            )}
          </div>

          <button
            type="submit"
            style={{
              width: '100%',
              padding: '12px 18px',
              borderRadius: '999px',
              border: 'none',
              backgroundColor: 'var(--accent)',
              color: '#FFFFFF',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 6px 18px rgba(147, 4, 0, 0.26)',
              transition: 'transform 0.12s ease, opacity 0.15s ease',
            }}
          >
            <span>Unlock Dashboard</span>
            <ArrowRight size={15} />
          </button>
        </form>

        <div
          style={{
            marginTop: '22px',
            paddingTop: '14px',
            borderTop: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            color: 'var(--text-dim)',
          }}
        >
          <span>Autonomous Multi-Agent v2.4</span>
          <span>58 Wards · Belagavi</span>
        </div>
      </div>

      <style>{`
        @keyframes loginShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-5px); }
          80% { transform: translateX(5px); }
        }
      `}</style>
    </div>
  )
}
