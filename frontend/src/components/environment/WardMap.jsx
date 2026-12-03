import React, { useState, useMemo } from 'react'
import { MapContainer, TileLayer, Polygon, CircleMarker, Tooltip, useMap } from 'react-leaflet'
import {
  CheckCircle2,
  Search,
  X,
  Layers,
  MapPin,
  Wind,
  Thermometer,
  Volume2,
  AlertTriangle,
  RotateCw,
  Info,
  Sliders,
  Tag
} from 'lucide-react'

const BELAGAVI_CENTER = [15.8497, 74.4977]

function MapPanController({ center, zoom = 12 }) {
  const map = useMap()
  React.useEffect(() => {
    if (center) {
      map.flyTo(center, zoom, { duration: 1.2 })
    }
  }, [center, zoom, map])
  return null
}

/**
 * Computes layer-specific color, border, and diagnostic telemetry for each ward.
 * Tiers:
 * - normal: Green (#22C55E)
 * - moderate anomaly: Yellow (#EAB308)
 * - high-priority anomaly: Red (#EF4444)
 * - unverified: ntg (transparent fill, neutral dashed border #94A3B8)
 */
export function getWardLayerData(w, activeLayer) {
  // If unmonitored / awaiting physical sensor node:
  if (!w.is_monitored || w.status === 'unverified') {
    return {
      status: 'unverified',
      color: 'transparent',
      borderColor: '#94A3B8',
      borderDash: '6, 6',
      badgeBg: 'rgba(100, 116, 139, 0.12)',
      badgeColor: '#64748B',
      label: 'Unverified (Awaiting Sensor)',
      shortStatus: 'Unverified',
      valDisplay: 'Awaiting Physical Sensor Deployment',
      details: 'Peripheral municipal boundary. No continuous sensor station active yet.'
    }
  }

  // 1. AIR QUALITY LAYER (CPCB NAAQS / AQI)
  if (activeLayer === 'air') {
    const aqi = w.current_aqi || 84.0
    if (w.status === 'critical' || aqi > 200) {
      return {
        status: 'critical',
        color: '#EF4444',
        borderColor: '#B91C1C',
        badgeBg: 'rgba(239, 68, 68, 0.12)',
        badgeColor: '#B91C1C',
        label: 'Air Quality: Poor / High Particulate',
        shortStatus: `Poor (AQI ${aqi})`,
        valDisplay: `${aqi} AQI • High Dust & Particulates`,
        details: 'Elevated PM2.5/PM10 concentration exceeding CPCB safe limits.'
      }
    } else if (w.status === 'moderate' || aqi > 100) {
      return {
        status: 'moderate',
        color: '#EAB308',
        borderColor: '#B45309',
        badgeBg: 'rgba(234, 179, 8, 0.14)',
        badgeColor: '#B45309',
        label: 'Air Quality: Moderate',
        shortStatus: `Moderate (AQI ${aqi})`,
        valDisplay: `${aqi} AQI • Moderate Traffic Dust`,
        details: 'Moderate particulate buildup near busy junctions and commercial roads.'
      }
    } else {
      return {
        status: 'normal',
        color: '#16A34A',
        borderColor: '#15803D',
        badgeBg: 'rgba(22, 163, 74, 0.12)',
        badgeColor: '#15803D',
        label: 'Air Quality: Clean / Satisfactory',
        shortStatus: `Clean (AQI ${aqi})`,
        valDisplay: `${aqi} AQI • Clean Ambient Air`,
        details: 'Air quality stays comfortably within CPCB safe limits.'
      }
    }
  }

  // 2. WEATHER LAYER (Microclimate & Heat)
  if (activeLayer === 'weather') {
    const temp = w.temperature_celsius || 26.4
    const rh = w.humidity_percent || 68
    if (w.status === 'critical' || temp >= 31.0) {
      return {
        status: 'critical',
        color: '#EF4444',
        borderColor: '#B91C1C',
        badgeBg: 'rgba(239, 68, 68, 0.12)',
        badgeColor: '#B91C1C',
        label: 'Weather: Heat Hotspot',
        shortStatus: `Warm (${temp}°C)`,
        valDisplay: `${temp}°C • ${rh}% Humidity • Heat Pocket`,
        details: 'Higher afternoon surface warmth with limited street tree cover.'
      }
    } else if (w.status === 'moderate' || temp >= 28.0) {
      return {
        status: 'moderate',
        color: '#EAB308',
        borderColor: '#B45309',
        badgeBg: 'rgba(234, 179, 8, 0.14)',
        badgeColor: '#B45309',
        label: 'Weather: Mild Urban Warmth',
        shortStatus: `Mild (${temp}°C)`,
        valDisplay: `${temp}°C • ${rh}% Humidity • Busy Street`,
        details: 'Moderate daytime warmth around dense asphalt corridors.'
      }
    } else {
      return {
        status: 'normal',
        color: '#16A34A',
        borderColor: '#15803D',
        badgeBg: 'rgba(22, 163, 74, 0.12)',
        badgeColor: '#15803D',
        label: 'Weather: Comfortable Microclimate',
        shortStatus: `Pleasant (${temp}°C)`,
        valDisplay: `${temp}°C • ${rh}% Humidity • Cool Breeze`,
        details: 'Comfortable temperature with good tree canopy and airflow.'
      }
    }
  }

  // 3. NOISE LAYER (Acoustic Disturbance & Decibels)
  if (activeLayer === 'noise') {
    const db = w.noise_db || (w.status === 'critical' ? 78.5 : (w.status === 'moderate' ? 71.0 : 54.0))
    if (w.status === 'critical' || db >= 75.0) {
      return {
        status: 'critical',
        color: '#EF4444',
        borderColor: '#B91C1C',
        badgeBg: 'rgba(239, 68, 68, 0.12)',
        badgeColor: '#B91C1C',
        label: 'Noise: High Noise Corridor',
        shortStatus: `Loud (${db} dB)`,
        valDisplay: `${db} dB • Heavy Traffic / Industry`,
        details: 'Elevated decibel levels from heavy vehicles or industrial workshops.'
      }
    } else if (w.status === 'moderate' || db >= 68.0) {
      return {
        status: 'moderate',
        color: '#EAB308',
        borderColor: '#B45309',
        badgeBg: 'rgba(234, 179, 8, 0.14)',
        badgeColor: '#B45309',
        label: 'Noise: Moderate Street Noise',
        shortStatus: `Busy (${db} dB)`,
        valDisplay: `${db} dB • Active Market / Traffic`,
        details: 'Peak-hour road traffic and commercial activity noise.'
      }
    } else {
      return {
        status: 'normal',
        color: '#16A34A',
        borderColor: '#15803D',
        badgeBg: 'rgba(22, 163, 74, 0.12)',
        badgeColor: '#15803D',
        label: 'Noise: Calm / Residential',
        shortStatus: `Calm (${db} dB)`,
        valDisplay: `${db} dB • Within Calm Range`,
        details: 'Quiet residential or campus stretch within safe daytime limits.'
      }
    }
  }

  // 4. OVERALL WARD STATUS LAYER
  if (w.status === 'critical' || w.anomaly_details?.priority === 'critical') {
    return {
      status: 'critical',
      color: '#EF4444',
      borderColor: '#B91C1C',
      badgeBg: 'rgba(239, 68, 68, 0.12)',
      badgeColor: '#B91C1C',
      label: 'High-Priority Environmental Alert',
      shortStatus: 'Alert (Elevated)',
      valDisplay: 'Elevated Pollution / Noise Level',
      details: w.anomaly_details?.reason || 'Particulate or noise spike flagged above city baseline.'
    }
  } else if (w.status === 'moderate' || w.anomaly_details?.priority === 'warning' || w.anomaly_details?.is_anomaly) {
    return {
      status: 'moderate',
      color: '#EAB308',
      borderColor: '#B45309',
      badgeBg: 'rgba(234, 179, 8, 0.14)',
      badgeColor: '#B45309',
      label: 'Moderate Watch Zone',
      shortStatus: 'Moderate Watch',
      valDisplay: 'Slightly Above Normal Baseline',
      details: w.anomaly_details?.reason || 'Moderate traffic dust or peak-hour activity noticed.'
    }
  } else {
    return {
      status: 'normal',
      color: '#16A34A',
      borderColor: '#15803D',
      badgeBg: 'rgba(22, 163, 74, 0.12)',
      badgeColor: '#15803D',
      label: 'Normal / Clean Conditions',
      shortStatus: 'Normal (Safe)',
      valDisplay: 'Clean Baseline Conditions',
      details: 'Air quality, temperature, and ambient noise are within normal range.'
    }
  }
}

export default function WardMap({ wards = [], onSelectWard, selectedWardId }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [activeWard, setActiveWard] = useState(null)

  React.useEffect(() => {
    if (!selectedWardId) return
    const matched = wards.find(
      (w) => w.ward_id === selectedWardId || w.ward_number === selectedWardId
    )
    if (matched) setActiveWard(matched)
  }, [selectedWardId, wards])
  const [filterType, setFilterType] = useState('all') // all, live, grey
  const [activeLayer, setActiveLayer] = useState('anomaly') // anomaly, air, weather, noise
  const [mapProvider, setMapProvider] = useState('osm')
  const [boldBorders, setBoldBorders] = useState(true) // Bold borders for clear visibility
  const [showLabels, setShowLabels] = useState(true) // Ward # labels on map
  const [resetKey, setResetKey] = useState(0)

  // Counts
  const liveCount = useMemo(() => wards.filter(w => w.is_monitored).length, [wards])
  const greyCount = useMemo(() => wards.filter(w => !w.is_monitored).length, [wards])

  // Count breakdown for current layer
  const layerBreakdown = useMemo(() => {
    let normal = 0
    let moderate = 0
    let critical = 0
    let unverified = 0

    wards.forEach(w => {
      const data = getWardLayerData(w, activeLayer)
      if (data.status === 'normal') normal++
      else if (data.status === 'moderate') moderate++
      else if (data.status === 'critical') critical++
      else unverified++
    })

    return { normal, moderate, critical, unverified }
  }, [wards, activeLayer])

  // Filtered wards for left list panel
  const filteredWards = useMemo(() => {
    let list = wards
    if (filterType === 'live') {
      list = list.filter(w => w.is_monitored)
    } else if (filterType === 'grey') {
      list = list.filter(w => !w.is_monitored)
    }

    if (!searchQuery.trim()) return list
    const q = searchQuery.toLowerCase().trim()
    return list.filter(w =>
      w.name.toLowerCase().includes(q) ||
      w.locality.toLowerCase().includes(q) ||
      String(w.ward_number) === q
    )
  }, [wards, filterType, searchQuery])

  const handleWardClick = (ward) => {
    setActiveWard(ward)
    if (onSelectWard) {
      onSelectWard(ward)
    }
  }

  // Pan target
  const panTarget = useMemo(() => {
    if (activeWard) return [activeWard.lat, activeWard.lng]
    return null
  }, [activeWard])

  const layerLabels = {
    anomaly: 'Overall Ward Conditions (Air, Heat & Noise)',
    air: 'Air Quality Index (CPCB Standards)',
    weather: 'Temperature & Local Microclimate',
    noise: 'Street & Industrial Noise Levels'
  }

  return (
    <div
      className="ward-map-shell"
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        minHeight: '580px',
        background: 'var(--bg-surface-raised, #FAF9F7)',
        borderRadius: '10px',
        overflow: 'hidden',
        border: '1px solid var(--border-hairline)',
        position: 'relative'
      }}
    >
      {/* 1. LEFT SIDEBAR PANEL */}
      <div style={{
        width: '300px',
        minWidth: '300px',
        background: 'var(--bg-surface, #FFFFFF)',
        borderRight: '1px solid var(--border-hairline)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 20
      }}>
        {/* Panel Header */}
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border-hairline)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <CheckCircle2 size={17} color="#16A34A" />
              <span style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                58 Wards Covered
              </span>
            </div>
            <span style={{
              background: 'var(--agent-env-bg, #F4F6EE)',
              color: 'var(--agent-env, #5D673B)',
              fontSize: '11px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              border: '1px solid var(--agent-env-border, #CBD2B2)'
            }}>
              {liveCount || 49}/58 Active
            </span>
          </div>

          <p style={{ margin: '0 0 12px', fontSize: '11.5px', color: 'var(--text-dim)', lineHeight: 1.4 }}>
            All 58 Belagavi municipal wards mapped. Select a ward to view AQI, weather &amp; noise details.
          </p>

          {/* Search Input */}
          <div style={{
            background: 'var(--bg-surface-raised, #FAF9F7)',
            border: '1px solid var(--border-hairline)',
            borderRadius: '8px',
            padding: '6px 10px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '10px'
          }}>
            <Search size={14} color="var(--text-dim)" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter ward # or locality..."
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-primary)',
                fontSize: '12px',
                width: '100%'
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: 0 }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* 3 Filter Pills */}
          <div style={{ display: 'flex', gap: '6px' }}>
            {[
              { id: 'all', label: `All (${wards.length || 58})` },
              { id: 'live', label: `Live (${liveCount || 49})` },
              { id: 'grey', label: `Unverified (${greyCount || 9})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilterType(tab.id)}
                style={{
                  flex: 1,
                  padding: '5px 0',
                  borderRadius: '999px',
                  border: filterType === tab.id ? 'none' : '1px solid var(--border-hairline)',
                  background: filterType === tab.id
                    ? (tab.id === 'live' ? '#16A34A' : 'var(--accent, #930400)')
                    : 'var(--bg-surface-raised, #FAF9F7)',
                  color: filterType === tab.id ? '#FFFFFF' : 'var(--text-secondary)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Ward List in left panel */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
          {filteredWards.map(w => {
            const isSelected = activeWard?.ward_id === w.ward_id
            const layerData = getWardLayerData(w, activeLayer)
            const dotColor = layerData.status === 'unverified' ? '#94A3B8' : layerData.color

            return (
              <div
                key={w.ward_id}
                onClick={() => handleWardClick(w)}
                style={{
                  padding: '9px 11px',
                  borderRadius: '8px',
                  background: isSelected ? 'var(--agent-env-bg, #F4F6EE)' : 'transparent',
                  border: isSelected ? '1px solid var(--agent-env, #5D673B)' : '1px solid transparent',
                  cursor: 'pointer',
                  marginBottom: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  transition: 'background 0.15s'
                }}
              >
                <span style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '50%',
                  background: dotColor,
                  flexShrink: 0,
                  border: layerData.status === 'unverified' ? '1.5px dashed #94A3B8' : 'none'
                }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {w.name?.startsWith('Ward ') ? w.name : `Ward ${w.ward_number}: ${w.name}`}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {w.locality} &bull; {layerData.shortStatus}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 2. MAP DISPLAY AREA */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, position: 'relative' }}>
        {/* Docked Top Controls Bar (Never overlaps zoom controls or drawer) */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          background: 'var(--bg-surface, #FFFFFF)',
          padding: '8px 12px',
          borderBottom: '1px solid var(--border-hairline)',
          zIndex: 30
        }}>
          {/* Left Layer Selectors */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
            {[
              { id: 'anomaly', label: 'Overall' },
              { id: 'air', label: 'Air Quality' },
              { id: 'weather', label: 'Weather' },
              { id: 'noise', label: 'Noise' }
            ].map(l => (
              <button
                key={l.id}
                onClick={() => setActiveLayer(l.id)}
                style={{
                  background: activeLayer === l.id ? 'var(--accent, #930400)' : 'var(--bg-surface-raised)',
                  border: activeLayer === l.id ? '1px solid var(--accent, #930400)' : '1px solid var(--border-hairline)',
                  borderRadius: '999px',
                  color: activeLayer === l.id ? '#FFFFFF' : 'var(--text-secondary)',
                  padding: '4px 11px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'background 0.15s ease'
                }}
              >
                {l.label}
              </button>
            ))}
          </div>

          {/* Right Provider, Border & Action Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setBoldBorders(b => !b)}
              title="Toggle border line weight for enhanced contrast"
              style={{
                background: boldBorders ? 'var(--accent-light, #FAECEB)' : 'var(--bg-surface-raised)',
                border: `1px solid ${boldBorders ? 'var(--accent, #930400)' : 'var(--border-hairline)'}`,
                borderRadius: '7px',
                color: boldBorders ? 'var(--accent, #930400)' : 'var(--text-secondary)',
                padding: '4px 8px',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Sliders size={11} />
              <span>{boldBorders ? 'Bold Borders' : 'Thin Borders'}</span>
            </button>

            <button
              onClick={() => setShowLabels(l => !l)}
              title="Toggle Ward # pill markers on map"
              style={{
                background: showLabels ? 'var(--agent-env-bg, #F4F6EE)' : 'var(--bg-surface-raised)',
                border: `1px solid ${showLabels ? 'var(--agent-env, #5D673B)' : 'var(--border-hairline)'}`,
                borderRadius: '7px',
                color: showLabels ? 'var(--agent-env, #5D673B)' : 'var(--text-secondary)',
                padding: '4px 8px',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Tag size={11} />
              <span>Labels: {showLabels ? 'On' : 'Off'}</span>
            </button>

            <select
              value={mapProvider}
              onChange={(e) => setMapProvider(e.target.value)}
              style={{
                background: 'var(--bg-surface-raised)',
                border: '1px solid var(--border-hairline)',
                borderRadius: '7px',
                color: 'var(--text-primary)',
                fontSize: '11px',
                fontWeight: 600,
                padding: '4px 7px',
                outline: 'none'
              }}
            >
              <option value="osm">OSM Light</option>
              <option value="carto-light">Clean Light</option>
              <option value="carto-dark">Dark Map</option>
            </select>

            <button
              onClick={() => {
                setActiveWard(null)
                setResetKey(k => k + 1)
              }}
              style={{
                background: 'var(--bg-surface-raised)',
                border: '1px solid var(--border-hairline)',
                borderRadius: '7px',
                color: 'var(--text-primary)',
                padding: '4px 8px',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <RotateCw size={11} />
              <span>Fit 58</span>
            </button>
          </div>
        </div>

        <div style={{ flex: 1, position: 'relative' }}>

        {/* Floating Bottom Left Legend */}
        <div style={{
          position: 'absolute',
          bottom: '16px',
          left: '16px',
          zIndex: 1000,
          background: 'var(--bg-surface, #FFFFFF)',
          padding: '12px 15px',
          borderRadius: '10px',
          border: '1px solid var(--border-hairline)',
          boxShadow: '0 8px 24px rgba(26, 25, 24, 0.14)',
          maxWidth: '295px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px', gap: '8px' }}>
            <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              WARD LEGEND
            </span>
            <span style={{ fontSize: '10px', color: 'var(--agent-env, #5D673B)', fontWeight: 700 }}>
              58 WARDS
            </span>
          </div>

          <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', marginBottom: '8px' }}>
            {layerLabels[activeLayer]}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#16A34A' }} />
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Normal / Clean</span>
              </div>
              <span style={{ fontSize: '10px', color: '#15803D', fontWeight: 700, background: 'rgba(22, 163, 74, 0.12)', padding: '1px 6px', borderRadius: '4px' }}>
                {layerBreakdown.normal} Wards
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#EAB308' }} />
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Moderate Watch</span>
              </div>
              <span style={{ fontSize: '10px', color: '#B45309', fontWeight: 700, background: 'rgba(234, 179, 8, 0.16)', padding: '1px 6px', borderRadius: '4px' }}>
                {layerBreakdown.moderate} Wards
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#EF4444' }} />
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>High Priority Alert</span>
              </div>
              <span style={{ fontSize: '10px', color: '#B91C1C', fontWeight: 700, background: 'rgba(239, 68, 68, 0.12)', padding: '1px 6px', borderRadius: '4px' }}>
                {layerBreakdown.critical} Wards
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: 'transparent', border: '1.8px dashed #94A3B8' }} />
                <span style={{ color: 'var(--text-dim)', fontWeight: 600 }}>Awaiting Sensor</span>
              </div>
              <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 700, background: 'rgba(100, 116, 139, 0.12)', padding: '1px 6px', borderRadius: '4px' }}>
                {layerBreakdown.unverified} Wards
              </span>
            </div>
          </div>
        </div>

        {/* Selected Ward Details Drawer */}
        {activeWard && (
          <div style={{
            position: 'absolute',
            top: '14px',
            right: '14px',
            bottom: '14px',
            width: '300px',
            background: 'var(--bg-surface, #FFFFFF)',
            border: '1px solid var(--border-hairline)',
            borderRadius: '10px',
            boxShadow: '0 14px 36px rgba(26, 25, 24, 0.16)',
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--accent, #930400)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  WARD {activeWard.ward_number} PROFILE
                </span>
                <h3 style={{ margin: '2px 0 0', fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {activeWard.name}
                </h3>
              </div>
              <button
                onClick={() => setActiveWard(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '14px 18px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {(() => {
                const layerData = getWardLayerData(activeWard, activeLayer)
                return (
                  <div style={{
                    padding: '11px 13px',
                    borderRadius: '8px',
                    background: layerData.badgeBg,
                    border: `1px solid ${layerData.borderColor}55`
                  }}>
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: '3px' }}>
                      {layerLabels[activeLayer]}
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: layerData.badgeColor, marginBottom: '4px' }}>
                      {layerData.shortStatus}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {layerData.details}
                    </div>
                  </div>
                )
              })()}

              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Locality: <strong style={{ color: 'var(--text-primary)' }}>{activeWard.locality}</strong> ({activeWard.zone} Zone)
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Coverage: <strong style={{ color: 'var(--text-primary)' }}>{activeWard.is_monitored ? 'Active Monitoring Node' : 'Boundary Only'}</strong>
              </div>

              {activeWard.current_aqi ? (
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Air Quality: <strong style={{ color: activeWard.current_aqi > 200 ? '#B91C1C' : (activeWard.current_aqi > 100 ? '#B45309' : '#15803D') }}>
                    {activeWard.current_aqi} AQI
                  </strong> ({activeWard.aqi_category})
                </div>
              ) : (
                <div style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
                  Air Quality: <em>Awaiting sensor setup</em>
                </div>
              )}

              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Weather: <strong style={{ color: 'var(--text-primary)' }}>{activeWard.temperature_celsius || 26.4}°C</strong> &bull; {activeWard.humidity_percent || 68}% Humidity
              </div>

              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Noise Reports: <strong style={{ color: 'var(--text-primary)' }}>{activeWard.community_noise_reports_count || 0} logged</strong>
              </div>

              {activeWard.key_landmarks && activeWard.key_landmarks.length > 0 && (
                <div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', fontWeight: 700, marginBottom: '6px' }}>KEY LANDMARKS</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {activeWard.key_landmarks.map((lm, i) => (
                      <span key={i} style={{ background: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', borderRadius: '6px', padding: '3px 8px', fontSize: '11px', color: 'var(--text-secondary)' }}>
                        {lm}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Leaflet MapContainer */}
        <MapContainer
          key={resetKey}
          center={BELAGAVI_CENTER}
          zoom={12}
          style={{ width: '100%', height: '100%' }}
          zoomControl={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url={
              mapProvider === 'carto-light'
                ? 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
                : mapProvider === 'carto-dark'
                ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
                : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
            }
          />

          <MapPanController center={panTarget} />

          {wards.map(w => {
            const isSelected = activeWard?.ward_id === w.ward_id
            const layerData = getWardLayerData(w, activeLayer)
            const isDimmed = filteredWards.length < wards.length && !filteredWards.some(fw => fw.ward_id === w.ward_id)

            const strokeColor = isSelected ? '#930400' : (layerData.status === 'unverified' ? '#94A3B8' : layerData.borderColor)
            const fillColor = layerData.status === 'unverified' ? 'transparent' : layerData.color
            const fillOpacity = layerData.status === 'unverified' ? 0 : (isSelected ? 0.55 : 0.38)
            const strokeDash = layerData.status === 'unverified' ? '6, 6' : undefined

            const borderWidth = isSelected ? 4.0 : (
              boldBorders
                ? (layerData.status === 'unverified' ? 2.4 : (layerData.status === 'critical' ? 3.5 : 2.8))
                : (layerData.status === 'unverified' ? 1.8 : 2.2)
            )

            return (
              <Polygon
                key={`poly-${w.ward_id}`}
                positions={w.polygon}
                pathOptions={{
                  color: strokeColor,
                  weight: borderWidth,
                  fillColor: fillColor,
                  fillOpacity: isDimmed ? 0.08 : fillOpacity,
                  dashArray: strokeDash,
                  opacity: isDimmed ? 0.35 : 1
                }}
                eventHandlers={{
                  click: () => handleWardClick(w)
                }}
              >
                <Tooltip sticky>
                  <div style={{ fontWeight: 700, fontSize: '12.5px', color: 'var(--text-primary, #1A1918)' }}>
                    Ward {w.ward_number} &mdash; {w.name}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim, #57534E)', marginTop: '2px' }}>
                    {w.locality} ({w.zone} Zone)
                  </div>
                  <div style={{
                    display: 'inline-block',
                    marginTop: '6px',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: layerData.badgeBg,
                    color: layerData.badgeColor,
                    fontSize: '11px',
                    fontWeight: 700,
                    border: `1px solid ${layerData.borderColor}44`
                  }}>
                    {layerData.shortStatus}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary, #44403C)', marginTop: '4px' }}>
                    {layerData.valDisplay}
                  </div>
                </Tooltip>
              </Polygon>
            )
          })}

          {/* Centroid markers & optional Ward # pills for clear ward identification */}
          {wards.map(w => {
            const isSelected = activeWard?.ward_id === w.ward_id
            const layerData = getWardLayerData(w, activeLayer)
            const dotColor = layerData.status === 'unverified' ? '#94A3B8' : layerData.color

            return (
              <CircleMarker
                key={`marker-${w.ward_id}`}
                center={[w.lat, w.lng]}
                radius={isSelected ? 7 : (showLabels ? 5 : 4)}
                pathOptions={{
                  fillColor: dotColor,
                  color: '#FFFFFF',
                  weight: isSelected ? 3 : 1.5,
                  fillOpacity: layerData.status === 'unverified' ? 0.8 : 1
                }}
                eventHandlers={{
                  click: () => handleWardClick(w)
                }}
              >
                {showLabels && (
                  <Tooltip permanent direction="center" className="ward-number-badge">
                    W{w.ward_number}
                  </Tooltip>
                )}
              </CircleMarker>
            )
          })}
        </MapContainer>
        </div>
      </div>
    </div>
  )
}
