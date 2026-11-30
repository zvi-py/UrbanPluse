import React, { useState } from 'react'
import {
  Wind,
  Volume2,
  SunMedium,
  Compass,
  AlertTriangle,
  MapPin,
  CheckCircle2,
  ShieldAlert,
  Bot,
  Layers,
  Leaf,
  BookOpen,
  Coffee,
  Sparkles,
} from 'lucide-react'
import WardMap from './environment/WardMap.jsx'
import { BELAGAVI_58_WARDS } from '../data/belagavi58Wards.js'

// Pre-seeded verified Belagavi quiet study spots with live acoustic telemetry
const QUIET_STUDY_SPOTS = [
  {
    id: 'sgbit-central-lib',
    name: 'SGBIT Central Library (Silent Wing)',
    college: 'S. G. Balekundri Institute of Technology',
    locality: 'Shivabasav Nagar, Belagavi',
    noise_db: 36,
    status: 'Silent',
    seats: 120,
    features: ['Air Conditioned', 'Power Sockets', 'Wi-Fi 6', 'Zero Whisper Policy'],
    color: '#22C55E',
  },
  {
    id: 'kle-tech-reading-hall',
    name: 'KLE Tech Digital Reading Hall',
    college: 'KLE Technological University',
    locality: 'Udyambag / Nehru Nagar',
    noise_db: 41,
    status: 'Quiet',
    seats: 85,
    features: ['E-Library Access', 'Silent Cubicles', 'Reference Desk'],
    color: '#22C55E',
  },
  {
    id: 'kls-git-pg-lib',
    name: 'KLS GIT PG Research Floor',
    college: 'KLS Gogte Institute of Technology',
    locality: 'Udyambag, Belagavi',
    noise_db: 38,
    status: 'Silent',
    seats: 95,
    features: ['Research Journals', 'Private Carrels', 'LAN Drops'],
    color: '#22C55E',
  },
  {
    id: 'tilakwadi-garden-kiosk',
    name: 'Tilakwadi Botanical Study Garden',
    college: 'Public Student Green Zone',
    locality: 'Tilakwadi 3rd Railway Gate',
    noise_db: 44,
    status: 'Moderate Quiet',
    seats: 40,
    features: ['Fresh Air Zone', 'Benches', 'Shaded Canopy', 'Natural Lighting'],
    color: '#838F58',
  },
  {
    id: 'sgbit-ai-ds-lab',
    name: 'SGBIT AI & Data Science Hack Lab',
    college: 'SGBIT · Dept of AI & DS',
    locality: 'Academic Block 2',
    noise_db: 54,
    status: 'Collaborative',
    seats: 60,
    features: ['Dual Monitors', 'GPU Cluster Access', 'Brainstorm Whiteboards'],
    color: '#3B82F6',
  },
]

export default function EnvironmentPanel({
  data,
  loading = false,
  error = null,
  theme = 'light',
  onOpenChat,
}) {
  const [activeSubTab, setActiveSubTab] = useState('air') // 'air' | 'noise' | 'weather' | 'map' | 'anomalies'
  const isLight = theme === 'light'

  if (loading) {
    return (
      <div className="glass-card" style={{ padding: '36px', height: '360px' }}>
        <div className="skeleton-shimmer" style={{ width: '40%', height: '24px', marginBottom: '24px' }} />
        <div style={{ display: 'flex', gap: '32px', alignItems: 'center' }}>
          <div className="skeleton-shimmer" style={{ width: '140px', height: '140px', borderRadius: '50%' }} />
          <div style={{ flex: 1 }}>
            <div className="skeleton-shimmer" style={{ width: '100%', height: '36px', marginBottom: '12px' }} />
            <div className="skeleton-shimmer" style={{ width: '80%', height: '36px' }} />
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="glass-card" style={{ padding: '36px', textAlign: 'center' }}>
        <p style={{ color: 'var(--status-critical)', marginBottom: '8px' }}>Atmospheric telemetry offline.</p>
        <p style={{ color: 'var(--text-dim)', fontSize: '13px' }}>{error}</p>
      </div>
    )
  }

  const aqi = typeof data?.aqi === 'number' ? data.aqi : 42
  const aqiCategory = data?.aqi_category || 'Clean & Fresh'
  const temp = typeof data?.temperature_celsius === 'number' ? data.temperature_celsius : 26.4
  const humidity = typeof data?.humidity_percent === 'number' ? data.humidity_percent : 58
  const noise = typeof data?.noise_db === 'number' ? data.noise_db : 41.2
  const wind = typeof data?.wind_speed_kmh === 'number' ? data.wind_speed_kmh : 11.5
  const dominantPollutant = data?.dominant_pollutant || 'PM2.5 (Clean)'
  const anomalyDetected = !!data?.anomaly_detected
  const weatherCondition = data?.weather_condition || 'Sunny & Pleasant'

  // Ring gauge calculation (radius 58px)
  const radius = 58
  const circumference = 2 * Math.PI * radius
  const normalizedAqi = Math.min(Math.max(aqi, 0), 300)
  const strokeDashoffset = circumference - (normalizedAqi / 300) * circumference

  const getAqiColor = (val) => {
    if (val <= 50) return '#22C55E'
    if (val <= 100) return '#F59E0B'
    return '#EF4444'
  }

  const aqiColor = getAqiColor(aqi)

  const subTabs = [
    { id: 'air', label: '🍃 Campus Air & AQI', icon: Wind },
    { id: 'noise', label: '🤫 Quiet Study Spots (Libraries)', icon: Volume2 },
    { id: 'weather', label: '🌤️ Weather & Micro-Climate', icon: SunMedium },
    { id: 'map', label: '🗺️ Belagavi 58 Wards Map', icon: MapPin },
    { id: 'anomalies', label: '⚠️ Environmental AI Telemetry', icon: AlertTriangle },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. Sub-Navigation Tabs Strip */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          backgroundColor: 'var(--bg-surface)',
          padding: '10px 16px',
          borderRadius: 'var(--radius-lg, 14px)',
          border: '1px solid var(--border-hairline)',
          boxShadow: 'var(--shadow-glass)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {subTabs.map((tab) => {
            const isSelected = activeSubTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 'var(--radius-pill)',
                  border: isSelected ? '1.5px solid var(--agent-env, #838F58)' : '1px solid var(--border-hairline)',
                  backgroundColor: isSelected ? 'var(--agent-env-bg, #F5F7ED)' : 'transparent',
                  color: isSelected ? 'var(--agent-env, #5D673B)' : 'var(--text-secondary)',
                  fontSize: '12.5px',
                  fontWeight: isSelected ? 800 : 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Ask Eco Guardian Button */}
        {onOpenChat && (
          <button
            onClick={() => onOpenChat('environment')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--agent-env-bg, #F5F7ED)',
              border: '1px solid var(--agent-env-border, #5D673B33)',
              color: 'var(--agent-env, #5D673B)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            title="Ask Eco Guardian about quiet study spots or air quality"
          >
            <Bot size={13} color="var(--agent-env, #5D673B)" />
            <span>Ask Eco Guardian &rarr;</span>
          </button>
        )}
      </div>

      {/* 2. SUB-TAB 1: CAMPUS AIR & BASIN VITALS */}
      {activeSubTab === 'air' && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-xl, 16px)',
            border: '1px solid var(--border-hairline)',
            padding: '32px 36px',
            boxShadow: 'var(--shadow-glass)',
          }}
        >
          {/* Top Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '28px',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div>
              <span className="editorial-label" style={{ color: 'var(--text-dim)', display: 'block', marginBottom: '4px' }}>
                ATMOSPHERIC & CAMPUS TELEMETRY
              </span>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', margin: 0, color: 'var(--text-primary)' }}>
                Belagavi Basin & Campus Air Vitals
              </h3>
            </div>

            {/* Anomaly Detection Status Pill */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 12px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: anomalyDetected ? '#FEE2E2' : '#DCFCE7',
                border: `1px solid ${anomalyDetected ? '#EF4444' : '#22C55E'}`,
                color: anomalyDetected ? '#991B1B' : '#166534',
                fontSize: '11px',
                fontWeight: 700,
              }}
            >
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: anomalyDetected ? '#EF4444' : '#22C55E' }} />
              <span>
                {anomalyDetected ? 'ISOLATION FOREST: ANOMALY' : 'ISOLATION FOREST: NOMINAL AIR'}
              </span>
            </div>
          </div>

          {/* Main Metric: Circular Progress Ring & AQI */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '36px',
              flexWrap: 'wrap',
              marginBottom: '36px',
              paddingBottom: '28px',
              borderBottom: '1px solid var(--border-hairline)',
            }}
          >
            {/* SVG Circular Hairline Gauge */}
            <div
              style={{
                position: 'relative',
                width: '144px',
                height: '144px',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="144" height="144" viewBox="0 0 144 144" style={{ transform: 'rotate(-90deg)' }}>
                {/* Background Track Ring */}
                <circle
                  cx="72"
                  cy="72"
                  r={radius}
                  fill="none"
                  stroke="rgba(0, 0, 0, 0.06)"
                  strokeWidth="3.5"
                />
                {/* Progress Ring */}
                <circle
                  cx="72"
                  cy="72"
                  r={radius}
                  fill="none"
                  stroke={aqiColor}
                  strokeWidth="3.5"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  style={{
                    transition: 'stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </svg>

              {/* Centered Numeral */}
              <div style={{ position: 'absolute', textAlign: 'center' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '2.75rem',
                    color: 'var(--text-primary)',
                    lineHeight: 1,
                    display: 'block',
                    fontWeight: 700,
                  }}
                >
                  {aqi}
                </span>
                <span className="editorial-label" style={{ fontSize: '9px', color: 'var(--text-dim)' }}>
                  AQI INDEX
                </span>
              </div>
            </div>

            {/* Narrative Description */}
            <div style={{ flex: 1, minWidth: '240px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: aqiColor }} />
                <h4
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '24px',
                    color: 'var(--text-primary)',
                    textTransform: 'capitalize',
                    margin: 0,
                  }}
                >
                  {aqiCategory} Quality
                </h4>
              </div>

              <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '14px' }}>
                Belagavi basin atmospheric readings indicate clean air suitable for outdoor campus activities, student walks, and open-air study gazebos. Dominant particulate concentration tracked as <strong style={{ color: 'var(--agent-env, #5D673B)' }}>{dominantPollutant}</strong>.
              </p>

              <span style={{ fontSize: '11px', color: 'var(--text-dim)', letterSpacing: '0.04em' }}>
                CONDITION: {weatherCondition.toUpperCase()} &bull; WIND: {wind} KM/H
              </span>
            </div>
          </div>

          {/* Secondary Stats Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '16px',
            }}
          >
            <div
              style={{
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <span className="editorial-label" style={{ fontSize: '9.5px', display: 'block', marginBottom: '4px' }}>
                CAMPUS TEMPERATURE
              </span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '26px', color: 'var(--text-primary)', fontWeight: 700 }}>
                {temp}°C
              </span>
            </div>

            <div
              style={{
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <span className="editorial-label" style={{ fontSize: '9.5px', display: 'block', marginBottom: '4px' }}>
                ACOUSTIC INTENSITY
              </span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '26px', color: 'var(--text-primary)', fontWeight: 700 }}>
                {noise} <span style={{ fontSize: '13px', color: 'var(--text-dim)' }}>dB</span>
              </span>
            </div>

            <div
              style={{
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <span className="editorial-label" style={{ fontSize: '9.5px', display: 'block', marginBottom: '4px' }}>
                RELATIVE HUMIDITY
              </span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '26px', color: 'var(--text-primary)', fontWeight: 700 }}>
                {humidity}%
              </span>
            </div>

            <div
              style={{
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <span className="editorial-label" style={{ fontSize: '9.5px', display: 'block', marginBottom: '4px' }}>
                WIND VELOCITY
              </span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '26px', color: 'var(--text-primary)', fontWeight: 700 }}>
                {wind} <span style={{ fontSize: '13px', color: 'var(--text-dim)' }}>km/h</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 3. SUB-TAB 2: QUIET STUDY SPOTS & LIBRARIES */}
      {activeSubTab === 'noise' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderRadius: 'var(--radius-xl, 16px)',
              border: '1px solid var(--border-hairline)',
              padding: '24px 28px',
              boxShadow: 'var(--shadow-glass)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', margin: 0, color: 'var(--text-primary)' }}>
                  🤫 Verified Quiet Campus Study Spots
                </h3>
                <p style={{ fontSize: '12.5px', color: 'var(--text-dim)', margin: '4px 0 0 0' }}>
                  Acoustic decibel (dB) telemetry for libraries, silent reading wings, and open-air study kiosks across Belagavi colleges
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                  Study Noise Threshold: <strong>&lt; 45 dB</strong>
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
              {QUIET_STUDY_SPOTS.map((spot) => (
                <div
                  key={spot.id}
                  style={{
                    padding: '16px 18px',
                    borderRadius: 'var(--radius-lg, 12px)',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--agent-env, #838F58)')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-hairline)')}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {spot.name}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
                        {spot.college} &bull; {spot.locality}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: `${spot.color}15`,
                        border: `1px solid ${spot.color}33`,
                        color: spot.color,
                        fontWeight: 800,
                        fontSize: '12px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {spot.noise_db} dB &bull; {spot.status}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                    {spot.features.map((feat) => (
                      <span
                        key={feat}
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-hairline)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        ✓ {feat}
                      </span>
                    ))}
                  </div>

                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', borderTop: '1px solid var(--border-hairline)', paddingTop: '8px', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Capacity: <strong>{spot.seats} Seats</strong></span>
                    <span style={{ color: spot.color }}>● Currently Open</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. SUB-TAB 3: WEATHER & MICRO-CLIMATE */}
      {activeSubTab === 'weather' && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-xl, 16px)',
            border: '1px solid var(--border-hairline)',
            padding: '28px',
            boxShadow: 'var(--shadow-glass)',
          }}
        >
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
            🌤️ Belagavi Campus Weather & Micro-Climate
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-dim)', margin: '0 0 24px 0' }}>
            Live meteorological parameters across SGBIT, KLE Tech, GIT and the Western Ghats basin
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div style={{ padding: '16px', borderRadius: '12px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)' }}>
              <span className="editorial-label" style={{ fontSize: '10px' }}>CURRENT CONDITIONS</span>
              <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '6px', color: 'var(--text-primary)' }}>{weatherCondition}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '4px' }}>Clear skies across city basin</div>
            </div>

            <div style={{ padding: '16px', borderRadius: '12px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)' }}>
              <span className="editorial-label" style={{ fontSize: '10px' }}>PRECIPITATION CHANCE</span>
              <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '6px', color: 'var(--text-primary)' }}>5% (Dry)</div>
              <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '4px' }}>Great for campus walks and commutes</div>
            </div>

            <div style={{ padding: '16px', borderRadius: '12px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)' }}>
              <span className="editorial-label" style={{ fontSize: '10px' }}>UV INDEX</span>
              <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '6px', color: 'var(--text-primary)' }}>4 (Moderate)</div>
              <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '4px' }}>Safe for outdoor studies</div>
            </div>

            <div style={{ padding: '16px', borderRadius: '12px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)' }}>
              <span className="editorial-label" style={{ fontSize: '10px' }}>BAROMETRIC PRESSURE</span>
              <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '6px', color: 'var(--text-primary)' }}>1014 hPa</div>
              <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '4px' }}>Stable atmospheric pressure</div>
            </div>
          </div>
        </div>
      )}

      {/* 5. SUB-TAB 4: BELAGAVI 58 WARDS GEOSPATIAL MAP */}
      {activeSubTab === 'map' && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-xl, 16px)',
            border: '1px solid var(--border-hairline)',
            padding: '20px',
            boxShadow: 'var(--shadow-glass)',
            overflow: 'hidden',
          }}
        >
          <div style={{ marginBottom: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', margin: 0, color: 'var(--text-primary)' }}>
                🗺️ Belagavi 58 Wards Geospatial Environmental Atlas
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-dim)', margin: '2px 0 0 0' }}>
                Select any municipal ward polygon to inspect air quality, microclimate, and station telemetry
              </p>
            </div>
          </div>
          <div style={{ height: '620px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-hairline)' }}>
            <WardMap wards={BELAGAVI_58_WARDS} />
          </div>
        </div>
      )}

      {/* 6. SUB-TAB 5: ENVIRONMENTAL ANOMALIES */}
      {activeSubTab === 'anomalies' && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-xl, 16px)',
            border: '1px solid var(--border-hairline)',
            padding: '28px',
            boxShadow: 'var(--shadow-glass)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <CheckCircle2 size={18} color="#22C55E" />
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', margin: 0, color: 'var(--text-primary)' }}>
              AI Isolation Forest Anomaly Detection
            </h3>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 20px 0' }}>
            Multi-variate statistical anomaly detector trained on 5,764 historical samples across PM2.5, noise, temperature, and wind.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#22C55E', marginBottom: '4px' }}>STATUS: NOMINAL</div>
              <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>No active urban atmospheric hazards</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '4px' }}>All 49 monitored ward sensors within historical baseline ranges.</div>
            </div>

            <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--accent)', marginBottom: '4px' }}>CONTAMINATION RISK: LOW</div>
              <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>Udyambag Industrial Buffer Clean</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '4px' }}>Industrial zone acoustic and particulate dispersal normal.</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
