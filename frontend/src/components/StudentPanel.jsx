import React, { useState, useEffect } from 'react'
import { Users, MessageSquare, Bot } from 'lucide-react'
import { dataService } from '../services/dataService.js'
import CommunityFeed from './community/CommunityFeed.jsx'
import DiscordChatHub from './community/DiscordChatHub.jsx'

export default function StudentPanel({
  onOpenChat,
  activeSubView,
  onChangeSubView,
  dmTargetUser,
  onClearDmTarget,
  onOpenProfile,
  onStartDm,
  renderPostCityCheck = null,
  renderComposerCityCheck = null,
  initialFeedSearch = '',
  onClearInitialFeedSearch = null,
}) {
  // Two clean modes: 'feed' (Instagram-like posts + City Check) or 'chat' (Discord-style Friends + DMs + Rooms)
  const [internalView, setInternalView] = useState('feed')
  const [tick, setTick] = useState(0)

  const resolvedPropView =
    activeSubView === 'dms' || activeSubView === 'chat' || activeSubView === 'people'
      ? 'chat'
      : activeSubView === 'feed'
      ? 'feed'
      : null

  const activeView = resolvedPropView || internalView

  const setActiveView = (v) => {
    setInternalView(v)
    if (onChangeSubView) onChangeSubView(v)
  }

  useEffect(() => {
    if (dmTargetUser) {
      setInternalView('chat')
    }
  }, [dmTargetUser])

  useEffect(() => {
    const sync = () => setTick((t) => t + 1)
    const unsub = dataService.subscribe(sync)
    window.addEventListener('up_data_changed', sync)
    return () => {
      if (typeof unsub === 'function') unsub()
      window.removeEventListener('up_data_changed', sync)
    }
  }, [])

  const postsCount = dataService.listPosts().length
  const dmUnread = dataService.getDmUnreadCount()
  const roomCounts = dataService.getRoomUnreadCounts()
  const roomUnreadTotal = Object.values(roomCounts || {}).reduce((acc, n) => acc + (Number(n) || 0), 0)
  const totalChatUnread = dmUnread + roomUnreadTotal

  const allProfiles = dataService.listProfiles()
  const onlineUsernames = new Set(dataService.getOnlineUsers ? dataService.getOnlineUsers() : [])
  const activeProfiles = allProfiles.filter((p) => onlineUsernames.has(p.username) || p.online)
  const displayPeers = (activeProfiles.length > 0 ? activeProfiles : allProfiles).slice(0, 5)
  const onlineCount = Math.max(onlineUsernames.size, activeProfiles.length)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Top Switcher Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '14px 18px',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg, 12px)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setActiveView('feed')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: 'var(--radius-pill)',
              border: activeView === 'feed' ? '1px solid var(--agent-student)' : '1px solid var(--border-hairline)',
              backgroundColor: activeView === 'feed' ? 'var(--agent-student-bg)' : 'transparent',
              color: activeView === 'feed' ? 'var(--agent-student)' : 'var(--text-secondary)',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Users size={14} />
            <span>Feed ({postsCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('chat')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: 'var(--radius-pill)',
              border: activeView === 'chat' ? '1px solid var(--agent-student)' : '1px solid var(--border-hairline)',
              backgroundColor: activeView === 'chat' ? 'var(--agent-student-bg)' : 'transparent',
              color: activeView === 'chat' ? 'var(--agent-student)' : 'var(--text-secondary)',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <MessageSquare size={14} />
            <span>Chat &amp; Friends</span>
            {totalChatUnread > 0 && (
              <span
                style={{
                  minWidth: '18px',
                  padding: '1px 6px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--accent)',
                  color: '#FFFFFF',
                  fontSize: '10px',
                  fontWeight: 800,
                  textAlign: 'center',
                }}
              >
                {totalChatUnread}
              </span>
            )}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div
            title="Online classmates"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 10px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              fontSize: '11px',
              color: 'var(--text-secondary)',
              fontWeight: 600,
            }}
          >
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#22C55E' }} />
            <span>{onlineCount} Online</span>
            <div style={{ display: 'flex', marginLeft: '4px' }}>
              {displayPeers.map((p, idx) => (
                <button
                  key={p.username}
                  type="button"
                  onClick={() => onOpenProfile && onOpenProfile(p.username)}
                  title={`${p.name} (@${p.username})`}
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    backgroundColor: p.color || '#265B9A',
                    color: '#FFFFFF',
                    fontSize: '9px',
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginLeft: idx > 0 ? '-5px' : 0,
                    border: '1.5px solid var(--bg-surface)',
                    padding: 0,
                    cursor: 'pointer',
                  }}
                >
                  {(p.name || p.username)[0].toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {onOpenChat && (
            <button
              type="button"
              onClick={() => onOpenChat('student')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 12px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'transparent',
                color: 'var(--agent-student)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Bot size={14} />
              <span>Ask Scholar</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      {activeView === 'feed' && (
        <CommunityFeed
          onOpenProfile={onOpenProfile}
          onStartDm={(username) => {
            if (onStartDm) onStartDm(username)
            else setActiveView('chat')
          }}
          renderPostCityCheck={renderPostCityCheck}
          renderComposerCityCheck={renderComposerCityCheck}
          initialSearchQuery={initialFeedSearch}
          onClearInitialSearch={onClearInitialFeedSearch}
        />
      )}

      {activeView === 'chat' && (
        <DiscordChatHub
          initialDmUser={dmTargetUser}
          onClearInitialDm={onClearDmTarget}
          onOpenProfile={onOpenProfile}
        />
      )}
    </div>
  )
}
