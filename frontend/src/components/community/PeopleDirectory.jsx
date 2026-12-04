import React, { useState, useEffect } from 'react'
import { Search, UserPlus, UserCheck, MessageSquare, Sparkles } from 'lucide-react'
import { dataService } from '../../services/dataService.js'
import UserAvatar from './UserAvatar.jsx'

export default function PeopleDirectory({ onOpenProfile, onStartDm }) {
  const [tick, setTick] = useState(0)
  const [query, setQuery] = useState('')

  useEffect(() => {
    return dataService.subscribe(() => setTick((t) => t + 1))
  }, [])

  const me = dataService.getCurrentUsername()
  const suggested = dataService.getSuggestedProfiles(me, 4)
  const allPeople = dataService.listProfiles({ q: query }).filter((p) => p.username !== me)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Suggested People (shared campus & interests) */}
      {!query.trim() && suggested.length > 0 && (
        <div
          style={{
            padding: '18px 20px',
            borderRadius: 'var(--radius-lg)',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-hairline)',
            boxShadow: 'var(--shadow-glass)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Suggested People for You
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
              Matched by campus &amp; interests
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '12px' }}>
            {suggested.map((person) => {
              const following = dataService.isFollowing(person.username)
              return (
                <div
                  key={person.username}
                  style={{
                    padding: '14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-surface-raised)',
                    border: '1px solid var(--border-hairline)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div>
                    <UserAvatar
                      username={person.username}
                      size={38}
                      showName
                      showHandle
                      showOnlineDot
                      onClickProfile={onOpenProfile}
                      subtitle={person.college}
                    />
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '8px' }}>
                      {person.sharedTraits?.length > 0
                        ? `Shared: ${person.sharedTraits.slice(0, 3).join(', ')}`
                        : person.headline}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => dataService.toggleFollow(person.username)}
                      style={{
                        flex: 1,
                        padding: '6px 10px',
                        borderRadius: 'var(--radius-pill)',
                        border: following ? '1px solid var(--border-hairline)' : 'none',
                        backgroundColor: following ? 'var(--bg-surface)' : 'var(--accent)',
                        color: following ? 'var(--text-primary)' : '#FFFFFF',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '4px',
                      }}
                    >
                      {following ? <UserCheck size={12} /> : <UserPlus size={12} />}
                      <span>{following ? 'Following' : 'Follow'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartDm && onStartDm(person.username)}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 'var(--radius-pill)',
                        border: '1px solid var(--agent-student-border)',
                        backgroundColor: 'var(--agent-student-bg)',
                        color: 'var(--agent-student)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <MessageSquare size={12} />
                      <span>Message</span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Search All People */}
      <div
        style={{
          padding: '18px 20px',
          borderRadius: 'var(--radius-lg)',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          boxShadow: 'var(--shadow-glass)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
          <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
            People Directory ({allPeople.length})
          </div>
          <div style={{ position: 'relative', minWidth: '240px', flex: '0 1 340px' }}>
            <Search size={13} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, @username, college, branch..."
              style={{
                width: '100%',
                padding: '8px 12px 8px 34px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface-raised)',
                color: 'var(--text-primary)',
                fontSize: '12.5px',
              }}
            />
          </div>
        </div>

        {allPeople.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-dim)' }}>
            No profiles matched "{query}".
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: '12px' }}>
            {allPeople.map((person) => {
              const following = dataService.isFollowing(person.username)
              const followersCount = dataService.getFollowers(person.username).length
              return (
                <div
                  key={person.username}
                  style={{
                    padding: '14px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface-raised)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                      <UserAvatar
                        username={person.username}
                        size={40}
                        showName
                        showHandle
                        showOnlineDot
                        onClickProfile={onOpenProfile}
                      />
                      <span style={{ fontSize: '10.5px', color: 'var(--text-dim)', fontWeight: 600 }}>
                        {followersCount} followers
                      </span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '8px' }}>
                      {person.college} · {person.branch}
                    </div>
                    {(person.interests || []).length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px' }}>
                        {(person.interests || []).slice(0, 4).map((s) => (
                          <span
                            key={s}
                            style={{
                              fontSize: '10px',
                              padding: '2px 7px',
                              borderRadius: 'var(--radius-pill)',
                              backgroundColor: 'var(--bg-surface)',
                              border: '1px solid var(--border-hairline)',
                              color: 'var(--text-secondary)',
                              fontWeight: 600,
                            }}
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => dataService.toggleFollow(person.username)}
                      style={{
                        flex: 1,
                        padding: '6px 10px',
                        borderRadius: 'var(--radius-pill)',
                        border: following ? '1px solid var(--border-hairline)' : 'none',
                        backgroundColor: following ? 'var(--bg-surface)' : 'var(--accent)',
                        color: following ? 'var(--text-primary)' : '#FFFFFF',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {following ? 'Following' : 'Follow'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartDm && onStartDm(person.username)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 'var(--radius-pill)',
                        border: '1px solid var(--agent-student-border)',
                        backgroundColor: 'var(--agent-student-bg)',
                        color: 'var(--agent-student)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Message
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
