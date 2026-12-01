import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Compass, Loader2, MapPin, ShieldAlert, Sparkles } from 'lucide-react'
import { runAreaCheck } from '../../services/areaCheck'

const VERDICT_META = {
  good: {
    label: 'Good',
    color: 'var(--agent-env)',
    bg: 'var(--agent-env-bg)',
    border: 'var(--agent-env-border)',
    Icon: CheckCircle2,
  },
  caution: {
    label: 'Caution',
    color: '#B45309',
    bg: 'rgba(217, 119, 6, 0.12)',
    border: 'rgba(217, 119, 6, 0.35)',
    Icon: AlertTriangle,
  },
  avoid: {
    label: 'Avoid',
    color: 'var(--accent)',
    bg: 'var(--agent-traffic-bg)',
    border: 'var(--agent-traffic-border)',
    Icon: ShieldAlert,
  },
}

export default function CityCheckPanel({
  lat,
  lng,
  area = '',
  start = '',
  end = '',
  purpose = 'meetup',
  radius_m = 2000,
  skills = [],
  onSelectAlternative = null,
  autoRun = false,
  title = 'Agent City Check',
}) {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(autoRun)

  const skillsKey = useMemo(() => (skills || []).join(','), [skills])

  const executeCheck = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await runAreaCheck({
        lat,
        lng,
        area,
        start,
        end,
        purpose,
        radius_m,
        skills,
      })
      setResult(data)
    } catch (err) {
      setError(err?.message || 'Unable to evaluate city conditions right now.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!autoRun) return
    const timer = setTimeout(() => {
      executeCheck()
    }, 220)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun, lat, lng, area, start, end, purpose, radius_m, skillsKey])

  if (!expanded && !result) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          padding: '8px 12px',
          borderRadius: '10px',
          border: '1px solid var(--border-hairline)',
          backgroundColor: 'var(--bg-surface-raised)',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
          <Sparkles size={14} color="var(--accent)" />
          <span>Check Traffic Rover, Eco Guardian, Gathering Scout &amp; Scholar Matcher for this time &amp; area</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setExpanded(true)
            executeCheck()
          }}
          style={{
            padding: '5px 12px',
            borderRadius: 'var(--radius-pill)',
            border: '1px solid var(--accent)',
            backgroundColor: 'var(--accent-light)',
            color: 'var(--accent)',
            fontSize: '11.5px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Run City Check
        </button>
      </div>
    )
  }

  const verdictStyle = VERDICT_META[result?.verdict] || VERDICT_META.good
  const VerdictIcon = verdictStyle.Icon

  const agentCards = result
    ? [
        {
          id: 'traffic',
          name: 'Traffic Rover',
          avatar: '/mascot-art/rover.png',
          color: 'var(--agent-traffic)',
          headline: result.agents?.traffic?.headline,
          detail:
            (result.agents?.traffic?.alternate_routes || []).length > 0
              ? `Alt route: ${result.agents.traffic.alternate_routes[0]}`
              : 'Normal corridor flow',
        },
        {
          id: 'environment',
          name: 'Eco Guardian',
          avatar: '/mascot-art/guardian.png',
          color: 'var(--agent-env)',
          headline: result.agents?.environment?.headline,
          detail: result.agents?.environment?.weather_summary,
        },
        {
          id: 'events',
          name: 'Gathering Scout',
          avatar: 'var(--agent-events)',
          colorRaw: 'var(--agent-events)',
          avatarImg: '/mascot-art/scout.png',
          headline: result.agents?.events?.headline,
          detail:
            (result.agents?.events?.nearby || []).length > 0
              ? result.agents.events.nearby.slice(0, 2).map((e) => e.title).join(' · ')
              : 'No clashing events nearby',
        },
        {
          id: 'student',
          name: 'Scholar Matcher',
          avatar: '/mascot-art/scholar.png',
          color: 'var(--agent-student)',
          headline: result.agents?.student?.headline,
          detail: 'Belagavi peer network ready',
        },
      ]
    : []

  return (
    <div
      style={{
        padding: '12px 14px',
        borderRadius: '12px',
        border: `1px solid ${result ? verdictStyle.border : 'var(--border-hairline)'}`,
        backgroundColor: 'var(--bg-surface-raised)',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      {/* Header Row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <Compass size={15} color="var(--accent)" />
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>{title}</span>

          {result && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '2px 10px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: verdictStyle.bg,
                border: `1px solid ${verdictStyle.border}`,
                color: verdictStyle.color,
                fontSize: '11px',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              <VerdictIcon size={12} />
              <span>{verdictStyle.label}</span>
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {result && (
            <span
              style={{
                fontSize: '10px',
                padding: '2px 8px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-dim)',
                fontWeight: 600,
              }}
            >
              {result.offlineFallback
                ? 'estimated offline'
                : `traffic: ${result.data_quality?.traffic || 'estimated'} · aqi: ${result.data_quality?.aqi || 'seeded'}`}
            </span>
          )}
          <button
            type="button"
            onClick={executeCheck}
            disabled={loading}
            style={{
              padding: '3px 9px',
              borderRadius: 'var(--radius-pill)',
              border: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              fontSize: '10.5px',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Checking…' : 'Refresh'}
          </button>
        </div>
      </div>

      {loading && !result && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
          <Loader2 size={14} className="spin-icon" />
          <span>Running Traffic Rover, Eco Guardian, Gathering Scout &amp; Scholar Matcher…</span>
        </div>
      )}

      {error && (
        <div style={{ fontSize: '12px', color: 'var(--accent)', fontWeight: 600 }}>{error}</div>
      )}

      {result && (
        <>
          <div style={{ fontSize: '12.5px', color: 'var(--text-primary)', lineHeight: 1.45, fontWeight: 500 }}>
            {result.summary}
          </div>

          {Array.isArray(result.reasons) && result.reasons.length > 0 && (
            <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '11.5px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              {result.reasons.map((r, idx) => (
                <li key={idx}>{r}</li>
              ))}
            </ul>
          )}

          {/* 4 Mascot Agent Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: '8px',
            }}
          >
            {agentCards.map((card) => (
              <div
                key={card.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                }}
              >
                <img
                  src={card.avatarImg || card.avatar}
                  alt={card.name}
                  width={28}
                  height={28}
                  style={{ width: '28px', height: '28px', objectFit: 'contain', flexShrink: 0, borderRadius: '6px' }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '10.5px', fontWeight: 700, color: card.colorRaw || card.color }}>
                    {card.name}
                  </div>
                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                    {card.headline}
                  </div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', lineHeight: 1.3, marginTop: '2px' }}>
                    {card.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Better Quieter Places */}
          {Array.isArray(result.alternatives) && result.alternatives.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '4px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>
                Better quieter places ({result.alternatives.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {result.alternatives.map((alt) => (
                  <div
                    key={alt.name}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-hairline)',
                      backgroundColor: 'var(--bg-surface)',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        <MapPin size={12} color="var(--agent-env)" />
                        <span>{alt.name}</span>
                        <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-dim)' }}>
                          · {alt.area} ({alt.distance_km} km)
                        </span>
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>{alt.why}</div>
                    </div>
                    {onSelectAlternative && (
                      <button
                        type="button"
                        onClick={() => onSelectAlternative(alt)}
                        style={{
                          padding: '5px 11px',
                          borderRadius: 'var(--radius-pill)',
                          border: '1px solid var(--agent-env-border)',
                          backgroundColor: 'var(--agent-env-bg)',
                          color: 'var(--agent-env)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                      >
                        Use this place
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
