import React from 'react'
import MetricCardsBar from '../MetricCardsBar.jsx'
import CityMap from '../CityMap.jsx'
import AgentNetworkVisualizer from '../AgentNetworkVisualizer.jsx'
import DiscoveryGrid from './DiscoveryGrid.jsx'
import AgentMascot from '../AgentMascot.jsx'
import AgentLineup from '../AgentLineup.jsx'
import { Navigation, Radio, CalendarPlus, ChevronRight, Cpu } from 'lucide-react'

export default function DashboardMain({
  overview,
  eventsData,
  trafficData,
  envData,
  studentData,
  alerts = [],
  onOpenHostModal,
  onOpenChat,
  onSelectTab,
  theme = 'light',
  agentSources,
}) {
  const isLight = theme === 'light'

  const resolvedAlerts = alerts && alerts.length > 0 ? alerts : [
    {
      severity: 'advisory',
      message: 'High-attendance tech gatherings detected near Tilakwadi. Traffic flow along Congress Road may experience minor slowing.',
      time: '12:30',
    },
    {
      severity: 'critical',
      message: 'Accident reported near Market Area corridor. Autonomous rerouting via NH48 Bypass saves ~8-12 minutes for campus commuters.',
      time: '14:15',
    },
  ]

  const corridorLocations = trafficData?.locations || [
    { location: 'Market Area (Khade Bazar)', congestion_score: 0.85, congestion_level: 'high', incident: 'accident' },
    { location: 'Khanapur Road (Udyambag)', congestion_score: 0.78, congestion_level: 'high', incident: 'none' },
    { location: 'College Road (BIMS)', congestion_score: 0.62, congestion_level: 'moderate', incident: 'roadwork' },
    { location: 'Congress Road (Tilakwadi)', congestion_score: 0.65, congestion_level: 'moderate', incident: 'none' },
    { location: 'Camp Area (Club Road)', congestion_score: 0.28, congestion_level: 'low', incident: 'none' },
    { location: 'NH48 Bypass Corridor', congestion_score: 0.30, congestion_level: 'low', incident: 'none' },
  ]

  const cardStyle = {
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-hairline)',
    borderRadius: 'var(--radius-lg)',
    padding: '24px',
    boxShadow: 'var(--shadow-glass)',
    transition: 'all 0.2s ease',
  }

  return (
    <div
      style={{
        flex: 1,
        padding: '28px 36px 48px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '28px',
        maxWidth: '1380px',
        margin: '0 auto',
        width: '100%',
      }}
    >
      {/* 1. THE MAIN THING: Belagavi Cartographic Atlas Hero Centerpiece */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-xl)',
          padding: '24px 28px 20px',
          boxShadow: 'var(--shadow-glass)',
        }}
      >
        <CityMap
          events={eventsData}
          trafficData={trafficData}
          theme={theme}
          embedded={true}
          onOpenChat={onOpenChat}
          onOpenHostModal={onOpenHostModal}
        />
      </div>

      {/* 2. Four Autonomous Agents Lineup (All 4 Next To Each Other) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
          padding: '12px 20px',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-hairline)',
          boxShadow: 'var(--shadow-glass)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          {/* All 4 Agents standing next to each other - click to chat */}
          <AgentLineup size={38} gap={6} onSelectAgent={(id) => onOpenChat && onOpenChat(id)} />
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
              Four Autonomous Intelligent Companions
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              Traffic (WINE) · Events (STRAWBERRY) · Student (HEAVENLY) · Environment (MATCHA) · Click any agent to chat
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--accent-light)',
              color: 'var(--accent)',
              border: '1px solid var(--border-accent)',
              fontFamily: 'monospace',
            }}
          >
            4 / 4 IN SYNC
          </span>
        </div>
      </div>

      {/* 3. Four Color-Coded Autonomous Agent Mascots Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '16px',
        }}
      >
        {/* Agent 1: Traffic - WINE (#930400) */}
        <div
          onClick={() => onOpenChat ? onOpenChat('traffic') : onSelectTab && onSelectTab('traffic')}
          title="Click to open Traffic Rover Chatbot"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--agent-traffic-border)',
            borderRadius: 'var(--radius-lg)',
            padding: '16px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            cursor: 'pointer',
            boxShadow: 'var(--shadow-glass)',
            transition: 'all 0.2s ease',
          }}
        >
          <div style={{ flexShrink: 0, width: '64px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AgentMascot agent="traffic" size={64} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <span style={{ fontSize: '9px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', backgroundColor: 'var(--agent-traffic-bg)', color: 'var(--agent-traffic)', fontFamily: 'monospace' }}>
                WINE · #930400
              </span>
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Traffic Rover
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              12 Corridors · Click to Chat
            </div>
          </div>
        </div>

        {/* Agent 2: Events - STRAWBERRY (#F9D1D9) */}
        <div
          onClick={() => onOpenChat ? onOpenChat('events') : onSelectTab && onSelectTab('events')}
          title="Click to open Gathering Scout Chatbot"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--agent-events-border)',
            borderRadius: 'var(--radius-lg)',
            padding: '16px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            cursor: 'pointer',
            boxShadow: 'var(--shadow-glass)',
            transition: 'all 0.2s ease',
          }}
        >
          <div style={{ flexShrink: 0, width: '64px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AgentMascot agent="events" size={64} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <span style={{ fontSize: '9px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', backgroundColor: 'var(--agent-events-bg)', color: 'var(--agent-events)', fontFamily: 'monospace' }}>
                STRAWBERRY · #F9D1D9
              </span>
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Gathering Scout
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              26+ Gatherings · Click to Chat
            </div>
          </div>
        </div>

        {/* Agent 3: Student - HEAVENLY (#95BAEB) */}
        <div
          onClick={() => onOpenChat ? onOpenChat('student') : onSelectTab && onSelectTab('student')}
          title="Click to open Scholar Matcher Chatbot"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--agent-student-border)',
            borderRadius: 'var(--radius-lg)',
            padding: '16px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            cursor: 'pointer',
            boxShadow: 'var(--shadow-glass)',
            transition: 'all 0.2s ease',
          }}
        >
          <div style={{ flexShrink: 0, width: '64px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AgentMascot agent="student" size={64} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <span style={{ fontSize: '9px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', backgroundColor: 'var(--agent-student-bg)', color: 'var(--agent-student)', fontFamily: 'monospace' }}>
                HEAVENLY · #95BAEB
              </span>
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Scholar Matcher
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              118 Scholars · Click to Chat
            </div>
          </div>
        </div>

        {/* Agent 4: Environment - MATCHA (#838F58) */}
        <div
          onClick={() => onOpenChat ? onOpenChat('environment') : onSelectTab && onSelectTab('environment')}
          title="Click to open Eco Guardian Chatbot"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--agent-env-border)',
            borderRadius: 'var(--radius-lg)',
            padding: '16px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            cursor: 'pointer',
            boxShadow: 'var(--shadow-glass)',
            transition: 'all 0.2s ease',
          }}
        >
          <div style={{ flexShrink: 0, width: '64px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AgentMascot agent="environment" size={64} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <span style={{ fontSize: '9px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', backgroundColor: 'var(--agent-env-bg)', color: 'var(--agent-env)', fontFamily: 'monospace' }}>
                MATCHA · #838F58
              </span>
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Eco Guardian
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              58 BCC Wards · Click to Chat
            </div>
          </div>
        </div>
      </div>

      {/* 3. Four Color-Coded Metric Cards (WINE · STRAWBERRY · HEAVENLY · MATCHA) */}
      <MetricCardsBar
        overview={overview}
        eventsData={eventsData}
        trafficData={trafficData}
        envData={envData}
        studentData={studentData}
        theme={theme}
      />

      {/* 3. Live 2-Column Operational Briefing */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* Left: Arterial Corridor Flow - WINE (#930400) & MATCHA (#838F58) */}
        <div style={{ ...cardStyle, border: '1px solid var(--agent-traffic-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--agent-traffic-bg)',
                  color: 'var(--agent-traffic)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Navigation size={15} />
              </div>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Arterial Corridor Congestion
              </span>
            </div>
            <button
              onClick={() => onSelectTab('traffic')}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--agent-traffic)',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Corridors &rarr;
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {corridorLocations.slice(0, 5).map((loc) => {
              const isHigh = loc.congestion_level === 'high'
              const isMod = loc.congestion_level === 'moderate'
              const color = isHigh ? 'var(--agent-traffic)' : isMod ? 'var(--agent-events)' : 'var(--agent-env)'

              return (
                <div
                  key={loc.location}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-surface-raised)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {loc.location}
                    </div>
                    {loc.incident && loc.incident !== 'none' && (
                      <div style={{ fontSize: '11px', color: 'var(--agent-traffic)', textTransform: 'capitalize', fontWeight: 600 }}>
                        Incident: {loc.incident}
                      </div>
                    )}
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '13px', fontFamily: 'monospace', fontWeight: 700, color: color }}>
                      {(loc.congestion_score * 100).toFixed(0)}% Delay
                    </div>
                    <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-dim)', fontWeight: 600 }}>
                      {loc.congestion_level}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right: Multi-Agent Synthesis Advisories - STRAWBERRY (#F9D1D9 / #9A243F) & WINE (#930400) */}
        <div style={{ ...cardStyle, border: '1px solid var(--agent-events-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--agent-events-bg)',
                  color: 'var(--agent-events)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Radio size={15} />
              </div>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Multi-Agent Synthesis Advisories
              </span>
            </div>
            <span style={{ fontSize: '10.5px', color: 'var(--text-dim)', fontFamily: 'monospace', fontWeight: 600 }}>
              LIVE FEED
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {resolvedAlerts.map((alert, idx) => {
              const isCrit = alert.severity === 'critical'
              const accentColor = isCrit ? 'var(--agent-traffic)' : 'var(--agent-events)'

              return (
                <div
                  key={idx}
                  style={{
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-surface-raised)',
                    border: '1px solid var(--border-hairline)',
                    borderLeft: `3px solid ${accentColor}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '10px', fontWeight: 700, color: accentColor, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      {isCrit ? 'CORRIDOR ALERT' : 'CROSS-AGENT ADVISORY'}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-dim)', fontFamily: 'monospace' }}>
                      {alert.time || '14:15'}
                    </span>
                  </div>
                  <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
                    {alert.message}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* 4. Four Intelligent Agents Architecture */}
      <div>
        <AgentNetworkVisualizer
          onSelectAgent={onSelectTab}
          agentSources={agentSources}
          onOpenChat={onOpenChat}
        />
      </div>

      {/* 5. Quick Operational Shortcuts */}
      <div>
        <DiscoveryGrid
          onOpenHostModal={onOpenHostModal}
          onSelectTab={onSelectTab}
          studentCount={studentData?.total_students || 118}
          eventsCount={eventsData?.total_events || (Array.isArray(eventsData?.events) ? eventsData.events.length : 26)}
          theme={theme}
        />
      </div>
    </div>
  )
}
