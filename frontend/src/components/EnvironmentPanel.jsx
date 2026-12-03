import React, { useMemo, useState } from 'react'
import {
  Wind,
  Volume2,
  MapPin,
  Bot,
  Search,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'
import WardMap from './environment/WardMap.jsx'
import { BELAGAVI_58_WARDS } from '../data/belagavi58Wards.js'

const QUIET_STUDY_SPOTS = [
  {
    id: 'sgbit-central-lib',
    name: 'SGBIT Central Library (Silent Wing)',
    college: 'S. G. Balekundri Institute of Technology',
    locality: 'Shivabasav Nagar, Belagavi',
    noise_db: 36,
    status: 'Silent',
    seats: 120,
    features: ['Air Conditioned', 'Power Sockets', 'Wi-Fi', 'Quiet Zone'],
    color: '#16A34A',
  },
  {
    id: 'kle-tech-reading-hall',
    name: 'KLE Tech Digital Reading Hall',
    college: 'KLE Technological University',
    locality: 'Udyambag, Belagavi',
    noise_db: 41,
    status: 'Quiet',
    seats: 85,
    features: ['Digital Library', 'Reading Desks', 'Reference Wing'],
    color: '#16A34A',
  },
  {
    id: 'kls-git-pg-lib',
    name: 'KLS GIT Research & Reference Wing',
    college: 'KLS Gogte Institute of Technology',
    locality: 'Udyambag, Belagavi',
    noise_db: 38,
    status: 'Silent',
    seats: 95,
    features: ['Journals', 'Quiet Cabins', 'Power & LAN'],
    color: '#16A34A',
  },
  {
    id: 'tilakwadi-garden-kiosk',
    name: 'Tilakwadi Municipal Study Park',
    college: 'Public Green Zone',
    locality: 'Tilakwadi 3rd Gate, Belagavi',
    noise_db: 44,
    status: 'Calm Outdoor',
    seats: 40,
    features: ['Fresh Air', 'Shaded Benches', 'Morning Sun'],
    color: '#5D673B',
  },
  {
    id: 'central-lib-camp',
    name: 'City Central Library Hall',
    college: 'Belagavi Public Library',
    locality: 'Camp Area, Belagavi',
    noise_db: 39,
    status: 'Silent',
    seats: 70,
    features: ['Public Access', 'Newspapers & Books', 'Quiet Hall'],
    color: '#16A34A',
  },
]

export default function EnvironmentPanel({
  data,
  loading = false,
  error = null,
  onOpenChat,
}) {
  const [activeSubTab, setActiveSubTab] = useState('overview') // 'overview' | 'spots' | 'map'
  const [spotFilter, setSpotFilter] = useState('all') // 'all' | 'silent'
  const [spotSearch, setSpotSearch] = useState('')

  const filteredSpots = useMemo(() => {
    const q = spotSearch.trim().toLowerCase()
    return QUIET_STUDY_SPOTS.filter((s) => {
      if (spotFilter === 'silent' && s.noise_db > 42) return false
      if (!q) return true
      return `${s.name} ${s.locality} ${s.college}`.toLowerCase().includes(q)
    })
  }, [spotFilter, spotSearch])

  if (loading) {
    return (
      <div className="glass-card" style={{ padding: '32px', height: '320px' }}>
        <div className="skeleton-shimmer" style={{ width: '40%', height: '24px', marginBottom: '20px' }} />
        <div className="skeleton-shimmer" style={{ width: '100%', height: '140px' }} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="glass-card" style={{ padding: '32px', textAlign: 'center' }}>
        <p style={{ color: 'var(--status-critical)', marginBottom: '8px' }}>Air quality &amp; weather unavailable.</p>
        <p style={{ color: 'var(--text-dim)', fontSize: '13px' }}>{error}</p>
      </div>
    )
  }

  const aqi = typeof data?.aqi === 'number' ? Math.round(data.aqi) : 72
  const aqiCategory = data?.aqi_category || (aqi <= 50 ? 'Good' : aqi <= 100 ? 'Moderate' : 'Poor')
  const temp = typeof data?.temperature_celsius === 'number' ? data.temperature_celsius : 28.5
  const humidity = typeof data?.humidity_percent === 'number' ? data.humidity_percent : 65
  const noise = typeof data?.noise_db === 'number' ? data.noise_db : 54.0
  const wind = typeof data?.wind_speed_kmh === 'number' ? data.wind_speed_kmh : 12.0
  const dominantPollutant = data?.dominant_pollutant || 'PM2.5'
  const anomalyDetected = Boolean(data?.anomaly_detected)
  const weatherCondition = String(data?.weather_condition || 'Partly Cloudy').replace(/_/g, ' ')

  const radius = 56
  const circumference = 2 * Math.PI * radius
  const normalizedAqi = Math.min(Math.max(aqi, 0), 300)
  const strokeDashoffset = circumference - (normalizedAqi / 300) * circumference
  const aqiColor = aqi <= 50 ? '#16A34A' : aqi <= 100 ? '#D97706' : '#930400'

  const advisoryText =
    aqi <= 50
      ? 'Air quality across Belagavi is clean and healthy for outdoor walks and sports.'
      : aqi <= 100
      ? 'Air is acceptable across Belagavi. Outdoor activities are comfortable for most people.'
      : 'Elevated dust or particulate levels detected near industrial corridors. Prefer indoor reading rooms.'

  const subTabs = [
    { id: 'overview', label: 'Air & Weather', icon: Wind },
    { id: 'spots', label: 'Quiet Spots', icon: Volume2 },
    { id: 'map', label: 'Ward Map (58)', icon: MapPin },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Clean Navigation Bar (No emojis) */}
      <div
        className="glass-card"
        style={{
          padding: '10px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {subTabs.map((tab) => {
            const Icon = tab.icon
            const isSelected = activeSubTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 'var(--radius-pill)',
                  border: isSelected ? '1.5px solid var(--agent-env, #5D673B)' : '1px solid var(--border-hairline)',
                  backgroundColor: isSelected ? 'var(--agent-env-bg, #F5F7ED)' : 'transparent',
                  color: isSelected ? 'var(--agent-env, #5D673B)' : 'var(--text-secondary)',
                  fontSize: '12.5px',
                  fontWeight: isSelected ? 700 : 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {onOpenChat && (
          <button
            type="button"
            onClick={() => onOpenChat('environment')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 13px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--agent-env-bg, #F5F7ED)',
              border: '1px solid var(--agent-env-border, #5D673B33)',
              color: 'var(--agent-env, #5D673B)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Bot size={13} />
            <span>Ask Eco Guardian</span>
          </button>
        )}
      </div>

      {/* TAB 1: COMBINED SIMPLE AIR & WEATHER */}
      {activeSubTab === 'overview' && (
        <div className="glass-card" style={{ padding: '26px 28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', margin: 0, color: 'var(--text-primary)' }}>
                Belagavi Air Quality &amp; Weather
              </h3>
              <div style={{ fontSize: '12.5px', color: 'var(--text-dim)', marginTop: '3px' }}>
                Current conditions across Belagavi city and neighborhoods
              </div>
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 12px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: anomalyDetected ? 'rgba(239, 68, 68, 0.1)' : 'rgba(22, 163, 74, 0.1)',
                border: `1px solid ${anomalyDetected ? 'rgba(239, 68, 68, 0.35)' : 'rgba(22, 163, 74, 0.35)'}`,
                color: anomalyDetected ? '#B91C1C' : '#15803D',
                fontSize: '11.5px',
                fontWeight: 700,
              }}
            >
              {anomalyDetected ? <AlertTriangle size={13} /> : <CheckCircle2 size={13} />}
              <span>{anomalyDetected ? 'Alert Active' : 'Conditions Normal'}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '32px', flexWrap: 'wrap', paddingBottom: '22px', borderBottom: '1px solid var(--border-hairline)' }}>
            <div style={{ position: 'relative', width: '136px', height: '136px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="136" height="136" viewBox="0 0 136 136" style={{ transform: 'rotate(-90deg)' }}>
                <circle cx="68" cy="68" r={radius} fill="none" stroke="rgba(0,0,0,0.07)" strokeWidth="4.5" />
                <circle
                  cx="68"
                  cy="68"
                  r={radius}
                  fill="none"
                  stroke={aqiColor}
                  strokeWidth="4.5"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                />
              </svg>
              <div style={{ position: 'absolute', textAlign: 'center' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '2.4rem', color: 'var(--text-primary)', fontWeight: 700, display: 'block', lineHeight: 1 }}>
                  {aqi}
                </span>
                <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-dim)', letterSpacing: '0.06em' }}>
                  AQI
                </span>
              </div>
            </div>

            <div style={{ flex: 1, minWidth: '220px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: aqiColor }} />
                <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', margin: 0, color: 'var(--text-primary)', textTransform: 'capitalize' }}>
                  {aqiCategory} Air
                </h4>
              </div>
              <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55, margin: '0 0 10px 0' }}>
                {advisoryText} Main pollutant: <strong>{dominantPollutant}</strong>.
              </p>
              <div style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'capitalize' }}>
                Weather: <strong style={{ color: 'var(--text-primary)' }}>{weatherCondition}</strong> · Wind {wind} km/h
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
            {[
              { label: 'Temperature', val: `${temp}°C`, sub: 'Feels pleasant' },
              { label: 'Humidity', val: `${humidity}%`, sub: 'Comfort range' },
              { label: 'Noise Level', val: `${noise} dB`, sub: noise <= 50 ? 'Calm zone' : 'Active street' },
              { label: 'Wind Speed', val: `${wind} km/h`, sub: 'Light breeze' },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  padding: '14px 16px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--bg-surface-raised)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  {item.label}
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
                  {item.val}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '2px' }}>
                  {item.sub}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: QUIET SPOTS */}
      {activeSubTab === 'spots' && (
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', margin: 0, color: 'var(--text-primary)' }}>
                Quiet Reading &amp; Work Spots in Belagavi
              </h3>
              <p style={{ fontSize: '12.5px', color: 'var(--text-dim)', margin: '3px 0 0 0' }}>
                Measured noise levels across Belagavi libraries and shaded parks (calm target: under 45 dB)
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
                <input
                  type="text"
                  value={spotSearch}
                  onChange={(e) => setSpotSearch(e.target.value)}
                  placeholder="Search area or spot..."
                  style={{ padding: '6px 10px 6px 28px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
                />
              </div>
              <button
                type="button"
                onClick={() => setSpotFilter((v) => (v === 'all' ? 'silent' : 'all'))}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-pill)',
                  border: spotFilter === 'silent' ? '1px solid var(--agent-env, #5D673B)' : '1px solid var(--border-hairline)',
                  backgroundColor: spotFilter === 'silent' ? 'var(--agent-env-bg, #F5F7ED)' : 'transparent',
                  color: spotFilter === 'silent' ? 'var(--agent-env, #5D673B)' : 'var(--text-secondary)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {spotFilter === 'silent' ? 'Showing Under 42 dB' : 'Filter Under 42 dB'}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '12px' }}>
            {filteredSpots.map((spot) => (
              <div
                key={spot.id}
                style={{
                  padding: '16px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>{spot.name}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>{spot.locality}</div>
                  </div>
                  <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: `${spot.color}18`, color: spot.color, fontWeight: 700, fontSize: '11.5px', whiteSpace: 'nowrap' }}>
                    {spot.noise_db} dB · {spot.status}
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                  {spot.features.map((feat) => (
                    <span
                      key={feat}
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {feat}
                    </span>
                  ))}
                </div>

                <div style={{ fontSize: '11px', color: 'var(--text-dim)', borderTop: '1px solid var(--border-hairline)', paddingTop: '8px', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Capacity: <strong>{spot.seats} seats</strong></span>
                  <span style={{ color: spot.color, fontWeight: 600 }}>Open</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BELAGAVI 58 WARDS MAP */}
      {activeSubTab === 'map' && (
        <div className="glass-card" style={{ padding: '20px', overflow: 'hidden' }}>
          <div style={{ marginBottom: '12px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', margin: 0, color: 'var(--text-primary)' }}>
              Belagavi 58 Wards Air &amp; Noise Map
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-dim)', margin: '2px 0 0 0' }}>
              Click any ward on the map to inspect local air quality and conditions
            </p>
          </div>
          <div style={{ height: '580px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-hairline)' }}>
            <WardMap wards={BELAGAVI_58_WARDS} />
          </div>
        </div>
      )}
    </div>
  )
}
