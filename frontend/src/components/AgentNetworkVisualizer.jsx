import React from 'react'
import { Navigation, Calendar, Users, Activity, Bot, ArrowRight, ShieldCheck, Zap } from 'lucide-react'
import AgentMascot from './AgentMascot.jsx'

export default function AgentNetworkVisualizer({ onSelectAgent, agentSources = {}, onOpenChat }) {
  const agents = [
    {
      id: 'traffic',
      number: '01',
      title: 'Traffic Intelligence Agent',
      colorTag: 'WINE · #930400',
      category: 'Municipal Transit',
      icon: Navigation,
      accent: 'var(--agent-traffic)',
      accentBg: 'var(--agent-traffic-bg)',
      accentBorder: 'var(--agent-traffic-border)',
      description: 'Monitors vehicular throughput across 12 Belagavi arterial corridors, dynamically routes campus commuters around bottlenecks.',
      telemetry: '12 Arteries · NH48 Bypass',
      source: agentSources.traffic || 'csv_fallback',
    },
    {
      id: 'events',
      number: '02',
      title: 'Event Intelligence Agent',
      colorTag: 'STRAWBERRY · #F9D1D9',
      category: 'Civic & Culture',
      icon: Calendar,
      accent: 'var(--agent-events)',
      accentBg: 'var(--agent-events-bg)',
      accentBorder: 'var(--agent-events-border)',
      description: 'Curates 26+ campus fests, tech symposiums, and cultural gatherings with TF-IDF vector ranking and crowd radius modeling.',
      telemetry: '26 Gatherings · BGM Basin',
      source: agentSources.events || 'csv_fallback',
    },
    {
      id: 'student',
      number: '03',
      title: 'Student Connectivity Agent',
      colorTag: 'HEAVENLY · #95BAEB',
      category: 'Campus Guilds',
      icon: Users,
      accent: 'var(--agent-student)',
      accentBg: 'var(--agent-student-bg)',
      accentBorder: 'var(--agent-student-border)',
      description: 'Connects engineering scholars across KLE Tech, KLS GIT, VTU, and BIMS through peer skill-matching and active project cells.',
      telemetry: '6 Colleges · Student Guilds',
      source: agentSources.student || 'stub',
    },
    {
      id: 'environment',
      number: '04',
      title: 'Campus Climate & Study Spots Agent',
      colorTag: 'MATCHA · #838F58',
      category: 'Campus Climate & Study Havens',
      icon: Activity,
      accent: 'var(--agent-env)',
      accentBg: 'var(--agent-env-bg)',
      accentBorder: 'var(--agent-env-border)',
      description: 'Surveils air quality indices, acoustic noise levels, and weather across Belagavi colleges and quiet study spots with anomaly alerts.',
      telemetry: 'Belagavi Zones · AQI & Decibels',
      source: agentSources.environment || 'csv_fallback',
    },
  ]

  return (
    <section
      style={{
        maxWidth: '1360px',
        margin: '0 auto 56px',
        padding: '0 clamp(16px, 3vw, 28px)',
        position: 'relative',
      }}
    >
      {/* Section Header with Sage Editorial Styling */}
      <div style={{ textAlign: 'center', marginBottom: '36px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 16px',
            borderRadius: 'var(--radius-pill)',
            background: 'var(--accent-light)',
            border: '1px solid var(--border-accent)',
            marginBottom: '16px',
          }}
        >
          <Bot size={13} color="var(--accent)" />
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: 'var(--accent)',
              textTransform: 'uppercase',
            }}
          >
            Autonomous Multi-Agent Synthesis
          </span>
        </div>

        <h2
          style={{
            fontSize: 'clamp(2rem, 3.8vw, 3.2rem)',
            fontFamily: 'var(--font-display)',
            color: 'var(--text-primary)',
            letterSpacing: '-0.02em',
            margin: '0 0 12px 0',
            fontWeight: 600,
          }}
        >
          Four Intelligent Agents. <span style={{ color: 'var(--accent)', fontStyle: 'italic' }}>One Connected City.</span>
        </h2>
        <p
          style={{
            fontSize: '14.5px',
            color: 'var(--text-secondary)',
            maxWidth: '680px',
            margin: '0 auto',
            lineHeight: 1.65,
          }}
        >
          Orchestrating Belagavi's urban ecosystem in real time through synchronized transit intelligence, civic gatherings, collegiate networks, and environmental vitals.
        </p>
      </div>

      {/* Autonomous Multi-Agent Intelligence Hub Banner */}
      <div
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-lg)',
          padding: '24px 28px',
          marginBottom: '28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '20px',
          boxShadow: 'var(--shadow-glass)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: '1 1 480px' }}>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              backgroundColor: 'var(--accent-light)',
              color: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Bot size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--accent)',
                }}
              >
                INTERACTIVE AGENT COMPANIONS
              </span>
              <span
                style={{
                  fontSize: '10px',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-secondary)',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-hairline)',
                  fontWeight: 600,
                }}
              >
                4 Autonomous Domains
              </span>
            </div>
            <h3
              style={{
                fontSize: '17px',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: '0 0 4px 0',
              }}
            >
              Belagavi Autonomous Multi-Agent Intelligence
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              Click any agent mascot to chat directly with its domain model, or drag mascots anywhere across your screen for live assistance.
            </p>
          </div>
        </div>

        {/* 4 Agent Chat Launch Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={() => onOpenChat && onOpenChat('traffic')}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--agent-traffic-bg)',
              color: 'var(--agent-traffic)',
              border: '1px solid var(--agent-traffic-border)',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
          >
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--agent-traffic)' }} />
            <span>Chat Traffic</span>
          </button>

          <button
            onClick={() => onOpenChat && onOpenChat('events')}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--agent-events-bg)',
              color: 'var(--agent-events)',
              border: '1px solid var(--agent-events-border)',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
          >
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--agent-events)' }} />
            <span>Chat Events</span>
          </button>

          <button
            onClick={() => onOpenChat && onOpenChat('student')}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--agent-student-bg)',
              color: 'var(--agent-student)',
              border: '1px solid var(--agent-student-border)',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
          >
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--agent-student)' }} />
            <span>Chat Scholar</span>
          </button>

          <button
            onClick={() => onOpenChat && onOpenChat('environment')}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--agent-env-bg)',
              color: 'var(--agent-env)',
              border: '1px solid var(--agent-env-border)',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
          >
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--agent-env)' }} />
            <span>Chat Eco</span>
          </button>
        </div>
      </div>

      {/* 4 Agent Cards Grid with Exact Theme Color Coding */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '20px',
        }}
      >
        {agents.map((agent) => {
          const Icon = agent.icon
          return (
            <div
              key={agent.id}
              onClick={() => onSelectAgent && onSelectAgent(agent.id)}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: `1px solid ${agent.accentBorder}`,
                borderRadius: 'var(--radius-lg)',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-glass)',
                position: 'relative',
              }}
            >
              <div>
                {/* Card Top: Number, Icon & Category */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        backgroundColor: agent.accentBg,
                        color: agent.accent,
                        border: `1px solid ${agent.accentBorder}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon size={19} />
                    </div>
                    <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', letterSpacing: '0.06em' }}>
                      AGENT {agent.number}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      style={{
                        fontSize: '9.5px',
                        padding: '2px 7px',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: agent.accentBg,
                        color: agent.accent,
                        border: `1px solid ${agent.accentBorder}`,
                        fontWeight: 700,
                        letterSpacing: '0.02em',
                        fontFamily: 'monospace',
                      }}
                    >
                      {agent.colorTag}
                    </span>
                    <span
                      style={{
                        fontSize: '10.5px',
                        padding: '3px 9px',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: agent.accentBg,
                        color: agent.accent,
                        border: `1px solid ${agent.accentBorder}`,
                        fontWeight: 700,
                      }}
                    >
                      {agent.category}
                    </span>
                  </div>
                </div>

                {/* 3D Mascot Character Stage */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '12px 0 16px',
                    backgroundColor: agent.accentBg,
                    borderRadius: 'var(--radius-md)',
                    marginBottom: '16px',
                    border: `1px solid ${agent.accentBorder}`,
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <AgentMascot agent={agent.id} size={110} />
                </div>

                {/* Agent Title */}
                <h3
                  style={{
                    fontSize: '16px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    letterSpacing: '-0.01em',
                    margin: '0 0 8px 0',
                  }}
                >
                  {agent.title}
                </h3>

                {/* Description */}
                <p
                  style={{
                    fontSize: '12.5px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.55,
                    margin: '0 0 16px 0',
                  }}
                >
                  {agent.description}
                </p>
              </div>

              {/* Card Footer: Telemetry summary & inspect link */}
              <div
                style={{
                  borderTop: '1px solid var(--border-hairline)',
                  paddingTop: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: '11px', color: 'var(--text-dim)', fontWeight: 500 }}>
                  {agent.telemetry}
                </span>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    color: agent.accent,
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                >
                  <span>Explore</span>
                  <ArrowRight size={13} />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
