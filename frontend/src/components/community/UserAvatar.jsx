import React from 'react'
import { dataService } from '../../services/dataService.js'

export default function UserAvatar({
  username,
  size = 34,
  showHandle = false,
  showName = false,
  showOnlineDot = false,
  onClickProfile = null,
  subtitle = '',
}) {
  const profile = dataService.getProfile(username)
  const displayName = profile?.name || username || 'Student'
  const initials = displayName
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  const color = profile?.color || '#265B9A'

  const handleClick = (e) => {
    if (onClickProfile && username) {
      e.stopPropagation()
      onClickProfile(username)
    }
  }

  const Tag = onClickProfile ? 'button' : 'span'

  return (
    <Tag
      {...(onClickProfile ? { type: 'button', onClick: handleClick, 'aria-label': `View profile of ${displayName}` } : {})}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '9px',
        background: 'transparent',
        border: 'none',
        padding: 0,
        cursor: onClickProfile ? 'pointer' : 'inherit',
        textAlign: 'left',
        color: 'inherit',
        fontFamily: 'inherit',
      }}
    >
      <div style={{ position: 'relative', width: `${size}px`, height: `${size}px`, flexShrink: 0 }}>
        {profile?.avatarUrl ? (
          <img
            src={profile.avatarUrl}
            alt={displayName}
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '1px solid var(--border-hairline)',
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              backgroundColor: `${color}1A`,
              color,
              border: `1.5px solid ${color}33`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: `${Math.max(10, Math.round(size * 0.38))}px`,
              fontWeight: 800,
            }}
          >
            {initials || 'U'}
          </div>
        )}
        {showOnlineDot && profile?.online && (
          <span
            style={{
              position: 'absolute',
              bottom: '0px',
              right: '0px',
              width: '9px',
              height: '9px',
              borderRadius: '50%',
              backgroundColor: '#22C55E',
              border: '1.5px solid var(--bg-surface)',
            }}
          />
        )}
      </div>

      {(showName || showHandle || subtitle) && (
        <div style={{ minWidth: 0 }}>
          {showName && (
            <div
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                lineHeight: 1.2,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {displayName}
            </div>
          )}
          {(showHandle || subtitle) && (
            <div style={{ fontSize: '11px', color: 'var(--text-dim)', lineHeight: 1.3 }}>
              {showHandle ? `@${username}` : ''}
              {showHandle && subtitle ? ' · ' : ''}
              {subtitle}
            </div>
          )}
        </div>
      )}
    </Tag>
  )
}
