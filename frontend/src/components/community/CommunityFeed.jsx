import React, { useState, useEffect } from 'react'
import {
  Plus,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  MessageSquare,
  Flag,
  MapPin,
  Clock,
  AlertTriangle,
  Search,
  Send,
  Check,
  Users,
  UserPlus,
  UserCheck,
} from 'lucide-react'
import { dataService } from '../../services/dataService.js'
import UserAvatar from './UserAvatar.jsx'
import PostComposerModal from './PostComposerModal.jsx'
import ReportDialog from './ReportDialog.jsx'

const TYPE_META = {
  article: { label: 'Article / Update', color: 'var(--agent-student)', bg: 'var(--agent-student-bg)' },
  ticket: { label: 'Extra Ticket / Plus-One', color: 'var(--agent-events)', bg: 'var(--agent-events-bg)' },
  project: { label: 'Project Partner', color: 'var(--agent-student)', bg: 'var(--agent-student-bg)' },
  meetup: { label: 'Meetup / Study Group', color: 'var(--agent-env)', bg: 'var(--agent-env-bg)' },
  ask: { label: 'Ask the City', color: 'var(--accent)', bg: 'var(--accent-light)' },
}

export default function CommunityFeed({
  onOpenProfile,
  onStartDm,
  renderPostCityCheck = null,
  renderComposerCityCheck = null,
  initialSearchQuery = '',
  onClearInitialSearch = null,
}) {
  const [tick, setTick] = useState(0)
  const [typeFilter, setTypeFilter] = useState('all')
  const [areaFilter, setAreaFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('all') // 'all' | 'today' | 'next7'
  const [followingOnly, setFollowingOnly] = useState(false)
  const [savedOnly, setSavedOnly] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (initialSearchQuery) {
      setSearchQuery(initialSearchQuery)
      if (onClearInitialSearch) onClearInitialSearch()
    }
  }, [initialSearchQuery, onClearInitialSearch])

  const [composerOpen, setComposerOpen] = useState(false)
  const [openCommentsFor, setOpenCommentsFor] = useState({})
  const [commentDrafts, setCommentDrafts] = useState({})
  const [commentError, setCommentError] = useState('')
  const [copiedId, setCopiedId] = useState(null)
  const [reportTarget, setReportTarget] = useState(null)

  useEffect(() => {
    return dataService.subscribe(() => setTick((t) => t + 1))
  }, [])

  const me = dataService.getCurrentUsername()
  let posts = dataService.listPosts({
    type: typeFilter,
    area: areaFilter,
    tag: tagFilter,
    q: searchQuery,
    followingOnly,
  })

  if (savedOnly) {
    posts = posts.filter((p) => p.savedByMe)
  }

  if (dateFilter !== 'all') {
    const now = new Date()
    const endToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const endNext7 = new Date(now.getTime() + 7 * 24 * 3600 * 1000)
    posts = posts.filter((p) => {
      if (!p.event_time) return false
      const d = new Date(p.event_time)
      if (dateFilter === 'today') return d >= now && d < endToday
      return d >= now && d <= endNext7
    })
  }

  const allAreas = Array.from(new Set(dataService.listPosts().map((p) => p.area).filter(Boolean))).sort()

  const handleShareLink = (post) => {
    const shareUrl = `${window.location.origin}/?tab=student&post=${post.id}`
    try {
      navigator.clipboard.writeText(shareUrl)
    } catch {}
    setCopiedId(post.id)
    setTimeout(() => setCopiedId(null), 1800)
  }

  const handleAddComment = (e, postId) => {
    e.preventDefault()
    setCommentError('')
    const text = commentDrafts[postId] || ''
    try {
      dataService.addComment(postId, text)
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }))
    } catch (err) {
      setCommentError(err.message)
    }
  }

  const handleUseAlternativeOnPost = (post, alt) => {
    if (!alt || post.author_username !== me) return
    dataService.updatePost(post.id, {
      area: alt.area,
      venue: alt.name,
      lat: alt.lat,
      lng: alt.lng,
    })
  }

  // Local Scholar Matcher fallback for Project Partner posts
  const getSuggestedPartnersForPost = (post) => {
    const skills = (post.meta?.skillsNeeded || post.tags || []).map((s) => s.toLowerCase())
    const profiles = dataService.listProfiles().filter((p) => p.username !== post.author_username)
    return profiles
      .map((p) => {
        const pSkills = (p.skills || []).map((s) => s.toLowerCase())
        const shared = pSkills.filter((s) => skills.some((req) => s.includes(req) || req.includes(s)))
        return { profile: p, shared, score: shared.length }
      })
      .filter((x) => x.score > 0 || x.profile.openToCollaborate)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Top Action & Filter Bar */}
      <div
        className="glass-card"
        style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ flex: '1 1 240px', position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tickets, project partners, study meetups, questions..."
              style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12.5px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              aria-label="Filter posts by area"
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
            >
              <option value="all">All Areas</option>
              {allAreas.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>

            <select
              aria-label="Filter posts by date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
            >
              <option value="all">Any Time</option>
              <option value="today">Today</option>
              <option value="next7">Next 7 Days</option>
            </select>

            <button
              type="button"
              onClick={() => setFollowingOnly((v) => !v)}
              style={{
                padding: '7px 12px',
                borderRadius: 'var(--radius-pill)',
                border: followingOnly ? '1px solid var(--agent-student)' : '1px solid var(--border-hairline)',
                backgroundColor: followingOnly ? 'var(--agent-student-bg)' : 'transparent',
                color: followingOnly ? 'var(--agent-student)' : 'var(--text-secondary)',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Following
            </button>

            <button
              type="button"
              onClick={() => setSavedOnly((v) => !v)}
              style={{
                padding: '7px 12px',
                borderRadius: 'var(--radius-pill)',
                border: savedOnly ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                backgroundColor: savedOnly ? 'var(--accent-light)' : 'transparent',
                color: savedOnly ? 'var(--accent)' : 'var(--text-secondary)',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Saved
            </button>

            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: 'var(--radius-pill)',
                border: 'none',
                backgroundColor: 'var(--accent)',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Plus size={14} />
              <span>Create Post</span>
            </button>
          </div>
        </div>

        {/* Type Pills + Active Tag Chip */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          {[
            { id: 'all', label: 'All Posts' },
            { id: 'article', label: 'Articles & Updates' },
            { id: 'ticket', label: 'Extra Ticket / Plus-One' },
            { id: 'project', label: 'Project Partner' },
            { id: 'meetup', label: 'Meetup / Study Group' },
            { id: 'ask', label: 'Ask the City' },
          ].map((pt) => (
            <button
              key={pt.id}
              type="button"
              onClick={() => setTypeFilter(pt.id)}
              style={{
                padding: '5px 12px',
                borderRadius: 'var(--radius-pill)',
                border: typeFilter === pt.id ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                backgroundColor: typeFilter === pt.id ? 'var(--accent-light)' : 'transparent',
                color: typeFilter === pt.id ? 'var(--accent)' : 'var(--text-secondary)',
                fontSize: '11.5px',
                fontWeight: typeFilter === pt.id ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              {pt.label}
            </button>
          ))}
          {tagFilter && (
            <button
              type="button"
              onClick={() => setTagFilter('')}
              style={{ padding: '4px 10px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--agent-student)', backgroundColor: 'var(--agent-student-bg)', color: 'var(--agent-student)', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
            >
              Tag: #{tagFilter} ×
            </button>
          )}
        </div>
      </div>

      {/* Posts List */}
      {posts.length === 0 ? (
        <div className="glass-card" style={{ padding: '36px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '13px' }}>
          No community posts match your filters yet. Be the first to post!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {posts.map((post) => {
            const tm = TYPE_META[post.type] || TYPE_META.ask
            const isOwn = post.author_username === me
            const authorFollowing = !isOwn && Boolean(me) && dataService.isFollowing(post.author_username)
            const comments = openCommentsFor[post.id] ? dataService.listComments(post.id) : []
            const hasLocationTime = typeof post.lat === 'number' && typeof post.lng === 'number' && Boolean(post.event_time)
            const partnerMatches = post.type === 'project' ? getSuggestedPartnersForPost(post) : []

            return (
              <article
                key={post.id}
                className="glass-card"
                style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}
              >
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                  <UserAvatar
                    username={post.author_username}
                    size={36}
                    showName
                    showHandle
                    showOnlineDot
                    subtitle={new Date(post.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    onClickProfile={onOpenProfile}
                  />

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {!isOwn && me && post.author_username && (
                      <button
                        type="button"
                        onClick={() => dataService.toggleFollow(post.author_username)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 9px',
                          borderRadius: 'var(--radius-pill)',
                          border: authorFollowing ? '1px solid var(--border-hairline)' : '1px solid var(--accent)',
                          backgroundColor: authorFollowing ? 'var(--bg-surface-raised)' : 'var(--accent)',
                          color: authorFollowing ? 'var(--text-primary)' : '#FFFFFF',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {authorFollowing ? <UserCheck size={11} /> : <UserPlus size={11} />}
                        <span>{authorFollowing ? 'Following' : 'Follow'}</span>
                      </button>
                    )}

                    <span style={{ fontSize: '10.5px', fontWeight: 800, padding: '3px 9px', borderRadius: 'var(--radius-pill)', backgroundColor: tm.bg, color: tm.color }}>
                      {tm.label}
                    </span>

                    {isOwn ? (
                      <select
                        aria-label="Post status"
                        value={post.status}
                        onChange={(e) => dataService.updatePost(post.id, { status: e.target.value })}
                        style={{ fontSize: '10.5px', fontWeight: 700, padding: '2px 8px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)' }}
                      >
                        <option value="open">Open</option>
                        <option value="filled">Filled</option>
                        <option value="closed">Closed</option>
                      </select>
                    ) : (
                      <span
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: post.status === 'open' ? 'var(--status-ok-bg)' : 'var(--bg-surface-raised)',
                          color: post.status === 'open' ? 'var(--status-ok)' : 'var(--text-dim)',
                        }}
                      >
                        {post.status}
                      </span>
                    )}
                  </div>
                </div>

                {/* Title & Body */}
                <div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-primary)' }}>
                    {post.title}
                  </h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                    {post.body}
                  </p>
                </div>

                {/* Type-specific structured summary */}
                {post.type === 'ticket' && (
                  <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div>
                      <strong>{post.meta?.eventTitle}</strong> · {post.meta?.ticketsCount || 1} ticket(s) · Face value ₹{post.meta?.faceValue || 0}
                    </div>
                    {post.meta?.companyNote && <div style={{ color: 'var(--text-secondary)' }}>{post.meta.companyNote}</div>}
                    <div style={{ fontSize: '11px', color: 'var(--agent-events)', display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                      <AlertTriangle size={12} />
                      <span>Face-value only. Never pay in advance — meet at the venue gate.</span>
                    </div>
                  </div>
                )}

                {post.type === 'project' && (
                  <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                      <span><strong>Commitment:</strong> {post.meta?.commitment || 'Flexible'}</span>
                      <span><strong>Deadline:</strong> {post.meta?.deadline || 'Open'}</span>
                      <span><strong>Mode:</strong> {post.meta?.mode || 'Hybrid'}</span>
                    </div>
                    {post.meta?.skillsNeeded?.length > 0 && (
                      <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', alignItems: 'center' }}>
                        <strong style={{ fontSize: '11px' }}>Skills needed:</strong>
                        {post.meta.skillsNeeded.map((sk) => (
                          <span key={sk} style={{ fontSize: '10.5px', padding: '2px 7px', borderRadius: 'var(--radius-pill)', backgroundColor: 'var(--agent-student-bg)', color: 'var(--agent-student)', fontWeight: 700 }}>
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}
                    {partnerMatches.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', paddingTop: '6px', borderTop: '1px solid var(--border-hairline)' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--agent-student)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Users size={12} /> Suggested partners:
                        </span>
                        {partnerMatches.map((m) => (
                          <button
                            key={m.profile.username}
                            type="button"
                            onClick={() => onOpenProfile && onOpenProfile(m.profile.username)}
                            style={{
                              padding: '2px 8px',
                              borderRadius: 'var(--radius-pill)',
                              border: '1px solid var(--agent-student-border)',
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--text-primary)',
                              fontSize: '11px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            @{m.profile.username}{m.shared.length > 0 ? ` (${m.shared.slice(0, 2).join(', ')})` : ''}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {post.type === 'meetup' && (
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    <span><strong>Purpose:</strong> {post.meta?.purpose || 'study'}</span>
                    <span><strong>Group size:</strong> {post.meta?.groupSize || 4}</span>
                    <span><strong>Spots left:</strong> {post.meta?.spotsLeft ?? 1}</span>
                  </div>
                )}

                {post.type === 'article' && (post.meta?.topic || post.meta?.sourceLink) && (
                  <div style={{ padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <span><strong>Category:</strong> {post.meta?.topic || 'City & Campus Update'}</span>
                    {post.meta?.sourceLink && /^https?:\/\//i.test(post.meta.sourceLink) && (
                      <a
                        href={post.meta.sourceLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--accent)', fontWeight: 700, textDecoration: 'none' }}
                      >
                        Read source link →
                      </a>
                    )}
                  </div>
                )}

                {/* Area / Time & Tags */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '12px', color: 'var(--text-secondary)', alignItems: 'center' }}>
                  {(post.area || post.venue) && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin size={13} color="var(--agent-traffic)" />
                      {post.area ? `${post.area} · ` : ''}{post.venue}
                    </span>
                  )}
                  {post.event_time && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={13} color="var(--text-dim)" />
                      {new Date(post.event_time).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>

                {post.tags?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {post.tags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTagFilter(t)}
                        style={{ padding: '2px 8px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-secondary)', fontSize: '11px', cursor: 'pointer' }}
                      >
                        #{t}
                      </button>
                    ))}
                  </div>
                )}

                {/* Phase 5 City Check Block for posts with location + time */}
                {hasLocationTime && renderPostCityCheck && renderPostCityCheck(post, (alt) => handleUseAlternativeOnPost(post, alt))}

                {/* Footer Actions */}
                <div style={{ paddingTop: '10px', borderTop: '1px solid var(--border-hairline)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => dataService.toggleLike(post.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '5px 10px',
                        borderRadius: 'var(--radius-pill)',
                        border: post.likedByMe ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                        backgroundColor: post.likedByMe ? 'var(--accent-light)' : 'transparent',
                        color: post.likedByMe ? 'var(--accent)' : 'var(--text-secondary)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Heart size={12} fill={post.likedByMe ? 'var(--accent)' : 'none'} />
                      <span>{post.likeCount}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOpenCommentsFor((prev) => ({ ...prev, [post.id]: !prev[post.id] }))}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '5px 10px',
                        borderRadius: 'var(--radius-pill)',
                        border: '1px solid var(--border-hairline)',
                        backgroundColor: 'transparent',
                        color: 'var(--text-secondary)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <MessageCircle size={12} />
                      <span>{post.commentCount}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => dataService.toggleSavePost(post.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '5px 10px',
                        borderRadius: 'var(--radius-pill)',
                        border: post.savedByMe ? '1px solid var(--agent-student)' : '1px solid var(--border-hairline)',
                        backgroundColor: post.savedByMe ? 'var(--agent-student-bg)' : 'transparent',
                        color: post.savedByMe ? 'var(--agent-student)' : 'var(--text-secondary)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Bookmark size={12} fill={post.savedByMe ? 'var(--agent-student)' : 'none'} />
                      <span>{post.savedByMe ? 'Saved' : 'Save'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShareLink(post)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '5px 10px',
                        borderRadius: 'var(--radius-pill)',
                        border: '1px solid var(--border-hairline)',
                        backgroundColor: 'transparent',
                        color: 'var(--text-secondary)',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {copiedId === post.id ? <Check size={12} color="var(--status-ok)" /> : <Share2 size={12} />}
                      <span>{copiedId === post.id ? 'Copied' : 'Share'}</span>
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {!isOwn && (
                      <button
                        type="button"
                        onClick={() => onStartDm && onStartDm(post.author_username)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '6px 12px',
                          borderRadius: 'var(--radius-pill)',
                          border: 'none',
                          backgroundColor: 'var(--agent-student)',
                          color: '#FFFFFF',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <MessageSquare size={12} />
                        <span>Message</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setReportTarget({ type: 'post', id: post.id, label: post.title })}
                      title="Report post"
                      style={{
                        padding: '6px',
                        borderRadius: '50%',
                        border: '1px solid var(--border-hairline)',
                        backgroundColor: 'transparent',
                        color: 'var(--text-dim)',
                        cursor: 'pointer',
                      }}
                    >
                      <Flag size={12} />
                    </button>
                  </div>
                </div>

                {/* Comments Drawer */}
                {openCommentsFor[post.id] && (
                  <div style={{ paddingTop: '10px', borderTop: '1px dashed var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {comments.length === 0 ? (
                      <div style={{ fontSize: '12px', color: 'var(--text-dim)' }}>No comments yet.</div>
                    ) : (
                      comments.map((c) => (
                        <div key={c.id} style={{ padding: '8px 10px', borderRadius: '8px', backgroundColor: 'var(--bg-surface-raised)', fontSize: '12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                            <UserAvatar username={c.author_username} size={18} showHandle onClickProfile={onOpenProfile} />
                            <span style={{ fontSize: '10px', color: 'var(--text-dim)' }}>
                              {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <div style={{ color: 'var(--text-primary)' }}>{c.body}</div>
                        </div>
                      ))
                    )}

                    <form onSubmit={(e) => handleAddComment(e, post.id)} style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        value={commentDrafts[post.id] || ''}
                        onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                        placeholder="Add a comment (no phone numbers or home addresses)..."
                        style={{ flex: 1, padding: '7px 12px', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
                      />
                      <button
                        type="submit"
                        style={{ padding: '7px 14px', borderRadius: 'var(--radius-pill)', border: 'none', backgroundColor: 'var(--accent)', color: '#FFFFFF', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Send size={12} /> Post
                      </button>
                    </form>
                    {commentError && <div style={{ fontSize: '11.5px', color: '#DC2626', fontWeight: 600 }}>{commentError}</div>}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      <PostComposerModal
        isOpen={composerOpen}
        onClose={() => setComposerOpen(false)}
        renderComposerCityCheck={renderComposerCityCheck}
      />

      <ReportDialog
        isOpen={Boolean(reportTarget)}
        targetType={reportTarget?.type || 'post'}
        targetId={reportTarget?.id || ''}
        targetLabel={reportTarget?.label || ''}
        onClose={() => setReportTarget(null)}
      />
    </div>
  )
}
