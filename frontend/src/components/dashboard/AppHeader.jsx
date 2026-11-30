import React from 'react'
import { Search, MapPin, RefreshCw, Sun, Moon, Bot } from 'lucide-react'
import AgentLineup from '../AgentLineup.jsx'

export default function AppHeader({
  searchQuery,
  setSearchQuery,
  onRefresh,
  loading,
  theme,
  onToggleTheme,
  onOpenChat,
  onOpenAssistant,
}) {
  const isLight = theme === 'light'

  return (
    <header
      className="app-header-container"
      style={{
        height: '56px',
        borderBottom: '1px solid var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        position: 'sticky',
        top: 0,
        zIndex: 90,
        transition: 'background-color 0.2s ease, border-color 0.2s ease',
      }}
    >
      {/* Mobile Brand Title (Shown only on phone screens) */}
      <div className="app-header-mobile-brand mobile-only">
        <img src="/app-icon.png" alt="UrbanPulse" style={{ width: '28px', height: '28px', borderRadius: '7px', objectFit: 'contain' }} />
        <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
          UrbanPulse
        </span>
      </div>

      {/* Desktop Search Bar with Keyboard Shortcut */}
      <div className="app-header-search-desktop desktop-only" style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, maxWidth: '480px' }}>
        <div
          style={{
            position: 'relative',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Search
            size={14}
            style={{
              position: 'absolute',
              left: '12px',
              color: 'var(--text-dim)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            placeholder="Search Belagavi campus fests, arterial corridors, wards..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 60px 8px 34px',
              borderRadius: 'var(--radius-pill)',
              border: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-surface-raised)',
              color: 'var(--text-primary)',
              fontSize: '12.5px',
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />
          <span
            style={{
              position: 'absolute',
              right: '10px',
              fontSize: '10px',
              color: 'var(--text-dim)',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
              padding: '2px 6px',
              borderRadius: '4px',
              pointerEvents: 'none',
              fontFamily: 'monospace',
            }}
          >
            ⌘K
          </span>
        </div>

        {/* Belagavi Locality Indicator */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 12px',
            borderRadius: 'var(--radius-pill)',
            backgroundColor: 'var(--bg-surface-raised)',
            border: '1px solid var(--border-hairline)',
            color: 'var(--text-secondary)',
            fontSize: '11.5px',
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}
        >
          <MapPin size={12} color="var(--accent)" />
          <span>Belagavi, KA</span>
        </div>

        {/* All Four Agents Standing Next To Each Other - Click to Chat */}
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <AgentLineup size={24} gap={3} onSelectAgent={onOpenChat} />
        </div>
      </div>

      {/* Right Controls: Sync Status, Theme Toggle, Refresh */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {/* All-Agents Multi-Agent City Briefing Assistant */}
        {onOpenAssistant && (
          <button
            onClick={onOpenAssistant}
            title="Open Belagavi Multi-Agent Executive Briefing"
            style={{
              background: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-primary)',
              padding: '5px 12px',
              borderRadius: 'var(--radius-pill)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              fontSize: '11px',
              fontWeight: 700,
              transition: 'all 0.15s ease',
            }}
          >
            <Bot size={13} color="var(--accent)" />
            <span>Briefing</span>
          </button>
        )}

        {/* Sync Status Badge in Sage Style */}
        <div
          className="desktop-only"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 12px',
            borderRadius: 'var(--radius-pill)',
            backgroundColor: 'var(--agent-student-bg)',
            border: '1px solid var(--agent-student-border)',
            color: 'var(--agent-student)',
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.04em',
            fontFamily: 'monospace',
          }}
        >
          <span
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: 'var(--agent-student)',
            }}
          />
          <span>4 / 4 AGENTS IN SYNC</span>
        </div>

        {/* Telemetry Refresh */}
        <button
          onClick={onRefresh}
          title="Refresh Telemetry"
          style={{
            background: 'var(--bg-surface-raised)',
            border: '1px solid var(--border-hairline)',
            color: 'var(--text-secondary)',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <RefreshCw size={13} className={loading ? 'spin' : ''} />
        </button>

        {/* Theme Toggle (Light / Dark) */}
        <button
          onClick={onToggleTheme}
          title={`Switch to ${isLight ? 'Dark' : 'Light'} Mode`}
          style={{
            background: 'var(--bg-surface-raised)',
            border: '1px solid var(--border-hairline)',
            color: 'var(--text-primary)',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          {isLight ? <Moon size={14} /> : <Sun size={14} />}
        </button>
      </div>
    </header>
  )
}
