import React, { useState, useEffect, useRef } from 'react'
import {
  X,
  MessageSquare,
  UserPlus,
  UserCheck,
  Users,
  Edit3,
  Briefcase,
  Award,
  ExternalLink,
  Flag,
  Ban,
  Check,
  Plus,
  Grid,
  Bookmark,
  Camera,
  Heart,
  MessageCircle,
  Search,
  MapPin,
  Shield,
  Trash2,
} from 'lucide-react'
import { dataService } from '../../services/dataService.js'
import UserAvatar from './UserAvatar.jsx'
import ReportDialog from './ReportDialog.jsx'

export default function ProfileModal({
  isOpen,
  username,
  onClose,
  onOpenProfile,
  onStartDm,
}) {
  const [tick, setTick] = useState(0)
  const [activeTab, setActiveTab] = useState('posts') // 'posts' | 'saved' | 'projects' | 'discover'
  const [listView, setListView] = useState(null) // null | 'followers' | 'following' | 'friends'
  const [listSearch, setListSearch] = useState('')
  const [discoverSearch, setDiscoverSearch] = useState('')
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const photoInputRef = useRef(null)

  useEffect(() => {
    setConfirmDelete(false)
  }, [isOpen, username])

  const [editForm, setEditForm] = useState({})
  const [newProjTitle, setNewProjTitle] = useState('')
  const [newProjDesc, setNewProjDesc] = useState('')
  const [newProjLink, setNewProjLink] = useState('')
  const [editError, setEditError] = useState('')

  useEffect(() => {
    return dataService.subscribe(() => setTick((t) => t + 1))
  }, [])

  useEffect(() => {
    setListView(null)
    setListSearch('')
    setDiscoverSearch('')
    setEditing(false)
    setEditError('')
    setActiveTab('posts')
  }, [username, isOpen])

  if (!isOpen || !username) return null

  const currentUsername = dataService.getCurrentUsername()
  const profile = dataService.getProfile(username)
  if (!profile) return null

  const isOwn = currentUsername === profile.username
  const followers = dataService.getFollowers(profile.username)
  const following = dataService.getFollowing(profile.username)
  const followingSet = new Set(following)
  const mutualFriends = followers.filter((u) => followingSet.has(u))

  const myFollowers = new Set(currentUsername ? dataService.getFollowers(currentUsername) : [])
  const myFollowing = new Set(currentUsername ? dataService.getFollowing(currentUsername) : [])

  const isFollowing = dataService.isFollowing(profile.username)
  const followsMe = myFollowers.has(profile.username)
  const isMutualWithMe = isFollowing && followsMe
  const isBlocked = dataService.getBlockedUsers().includes(profile.username)

  const userPosts = dataService.listPosts({ author: profile.username })
  const savedIds = new Set(isOwn && dataService.getSavedPostIds ? dataService.getSavedPostIds() : [])
  const savedPosts = isOwn ? dataService.listPosts().filter((p) => savedIds.has(p.id)) : []

  const allProfiles = dataService.listProfiles()
  const suggestedPeople = dataService.getSuggestedProfiles
    ? dataService.getSuggestedProfiles(currentUsername || profile.username, 12)
    : allProfiles.filter((p) => p.username !== (currentUsername || profile.username))

  const filteredDiscoverPeople = (discoverSearch.trim()
    ? allProfiles.filter((p) => {
        if (p.username === currentUsername) return false
        const q = discoverSearch.trim().toLowerCase().replace(/^@+/, '')
        return `${p.name} ${p.username} ${p.college} ${p.branch} ${p.headline || ''} ${(p.interests || []).join(' ')}`
          .toLowerCase()
          .includes(q)
      })
    : suggestedPeople
  )

  const startEdit = () => {
    setEditForm({
      name: profile.name,
      username: profile.username,
      branch: profile.branch,
      year: profile.year,
      college: profile.college,
      headline: profile.headline || '',
      bio: profile.bio || '',
      avatarUrl: profile.avatarUrl || '',
      interests: (profile.interests || []).join(', '),
      achievements: (profile.achievements || []).join(', '),
      openToCollaborate: Boolean(profile.openToCollaborate),
    })
    setEditError('')
    setEditing(true)
  }

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 1024 * 1024 * 2) {
      setEditError('Please choose an image under 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      if (editing) {
        setEditForm((prev) => ({ ...prev, avatarUrl: dataUrl }))
      } else if (isOwn) {
        dataService.updateProfile(profile.username, { avatarUrl: dataUrl })
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSaveEdit = (e) => {
    e.preventDefault()
    setEditError('')
    try {
      const updated = dataService.updateProfile(profile.username, {
        name: editForm.name,
        username: editForm.username,
        branch: editForm.branch,
        year: editForm.year,
        college: editForm.college,
        headline: editForm.headline,
        bio: editForm.bio,
        avatarUrl: editForm.avatarUrl,
        interests: editForm.interests.split(',').map((s) => s.trim()).filter(Boolean),
        achievements: editForm.achievements.split(',').map((s) => s.trim()).filter(Boolean),
        openToCollaborate: editForm.openToCollaborate,
      })
      setEditing(false)
      if (updated?.username && updated.username !== profile.username && onOpenProfile) {
        onOpenProfile(updated.username)
      }
    } catch (err) {
      setEditError(err.message || 'Could not update profile.')
    }
  }

  const handleAddProject = (e) => {
    e.preventDefault()
    if (!newProjTitle.trim()) return
    const nextProjects = [
      ...(profile.projects || []),
      { title: newProjTitle.trim(), desc: newProjDesc.trim(), link: newProjLink.trim() },
    ]
    dataService.updateProfile(profile.username, { projects: nextProjects })
    setNewProjTitle('')
    setNewProjDesc('')
    setNewProjLink('')
  }

  const handleToggleCollab = () => {
    if (!isOwn) return
    dataService.updateProfile(profile.username, { openToCollaborate: !profile.openToCollaborate })
  }

  const renderUserListRow = (uname) => {
    const u = dataService.getProfile(uname)
    if (!u) return null
    const meFollowing = myFollowing.has(u.username)
    const meFollowedBy = myFollowers.has(u.username)
    const isMe = u.username === currentUsername
    const mutual = meFollowing && meFollowedBy

    return (
      <div
        key={u.username}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          padding: '10px 12px',
          borderRadius: '12px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div
          onClick={() => {
            setListView(null)
            onOpenProfile(u.username)
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1, cursor: 'pointer' }}
        >
          <UserAvatar username={u.username} size={38} showOnlineDot />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>{u.name}</span>
              {mutual && (
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '1px 7px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(22, 163, 74, 0.12)',
                    color: '#15803D',
                  }}
                >
                  Friends
                </span>
              )}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              @{u.username} · {u.college}
            </div>
          </div>
        </div>

        {!isMe && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => dataService.toggleFollow(u.username)}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-pill)',
                border: meFollowing ? '1px solid var(--border-hairline)' : 'none',
                backgroundColor: meFollowing ? 'var(--bg-surface-raised)' : 'var(--accent)',
                color: meFollowing ? 'var(--text-primary)' : '#FFFFFF',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {meFollowing ? 'Following' : meFollowedBy ? 'Follow Back' : 'Follow'}
            </button>
            {onStartDm && (
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onStartDm(u.username)
                }}
                title={`Message @${u.username}`}
                style={{
                  padding: '6px 10px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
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
            )}
          </div>
        )}
      </div>
    )
  }

  const listItems = (listView === 'followers' ? followers : listView === 'following' ? following : mutualFriends).filter((uname) => {
    if (!listSearch.trim()) return true
    const u = dataService.getProfile(uname)
    const q = listSearch.toLowerCase()
    return `${uname} ${u?.name || ''} ${u?.college || ''}`.toLowerCase().includes(q)
  })

  const renderPostGridCard = (p) => (
    <div
      key={p.id}
      style={{
        padding: '14px',
        borderRadius: '14px',
        border: '1px solid var(--border-hairline)',
        backgroundColor: 'var(--bg-surface-raised)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '10px',
      }}
    >
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
          <span
            style={{
              fontSize: '10px',
              textTransform: 'uppercase',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            {p.type}
          </span>
          <span style={{ fontSize: '11px', color: 'var(--text-dim)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
            <MapPin size={10} /> {p.area || 'Belagavi'}
          </span>
        </div>
        {p.image && (
          <img
            src={p.image}
            alt={p.title}
            style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '10px', marginBottom: '8px' }}
          />
        )}
        <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px', lineHeight: 1.35 }}>
          {p.title}
        </div>
        <div
          style={{
            fontSize: '12px',
            color: 'var(--text-secondary)',
            lineHeight: 1.45,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {p.body}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid var(--border-hairline)', fontSize: '11.5px', color: 'var(--text-dim)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Heart size={12} /> {p.likes_count || (p.likes || []).length || 0}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <MessageCircle size={12} /> {p.comments_count || (p.comments || []).length || 0}
          </span>
        </div>
        <span style={{ fontSize: '10.5px', fontWeight: 600 }}>{p.status}</span>
      </div>
    </div>
  )

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${profile.name} profile`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10055,
        backgroundColor: 'rgba(15, 23, 42, 0.7)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '760px',
          maxHeight: '92vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.35)',
        }}
      >
        {/* Instagram-style Top Bar */}
        <div
          style={{
            padding: '14px 22px',
            borderBottom: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            backgroundColor: 'var(--bg-surface)',
            zIndex: 5,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
              @{profile.username}
            </span>
            {!isOwn && isMutualWithMe && (
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '2px 9px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(22, 163, 74, 0.12)',
                  color: '#15803D',
                }}
              >
                Friends
              </span>
            )}
            {profile.role !== 'member' && (
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--agent-student-bg)',
                  color: 'var(--agent-student)',
                  textTransform: 'uppercase',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Shield size={10} /> {profile.role}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '4px' }}
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '22px' }}>
          {/* Hidden file input for profile photo */}
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            style={{ display: 'none' }}
          />

          {/* Instagram Header Row */}
          <div style={{ display: 'flex', gap: '22px', flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: '18px' }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <div
                style={{
                  padding: '3px',
                  borderRadius: '50%',
                  background: isOwn || isMutualWithMe || profile.openToCollaborate
                    ? 'linear-gradient(135deg, #930400, #D97706, #0EA5E9)'
                    : 'var(--border-hairline)',
                }}
              >
                <div style={{ padding: '2px', borderRadius: '50%', backgroundColor: 'var(--bg-surface)' }}>
                  <UserAvatar username={profile.username} size={82} showOnlineDot />
                </div>
              </div>
              {isOwn && (
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  title="Change profile photo"
                  style={{
                    position: 'absolute',
                    right: '0',
                    bottom: '0',
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    border: '2px solid var(--bg-surface)',
                    backgroundColor: 'var(--accent)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Camera size={13} />
                </button>
              )}
            </div>

            <div style={{ flex: 1, minWidth: '240px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '21px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                    {profile.name}
                  </h2>
                  {[profile.college, profile.branch, profile.year].filter(Boolean).length > 0 && (
                    <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '2px' }}>
                      {[profile.college, profile.branch, profile.year].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </div>

                {/* Action buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {isOwn ? (
                    <>
                      <button
                        type="button"
                        onClick={() => (editing ? setEditing(false) : startEdit())}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '7px 14px',
                          borderRadius: 'var(--radius-pill)',
                          border: '1px solid var(--border-hairline)',
                          backgroundColor: 'var(--bg-surface-raised)',
                          color: 'var(--text-primary)',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Edit3 size={13} />
                        <span>{editing ? 'Cancel' : 'Edit Profile'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('discover')}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '7px 14px',
                          borderRadius: 'var(--radius-pill)',
                          border: 'none',
                          backgroundColor: 'var(--accent)',
                          color: '#FFFFFF',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <UserPlus size={13} />
                        <span>Find Friends</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => dataService.toggleFollow(profile.username)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '7px 16px',
                          borderRadius: 'var(--radius-pill)',
                          border: isFollowing ? '1px solid var(--border-hairline)' : 'none',
                          backgroundColor: isFollowing ? 'var(--bg-surface-raised)' : 'var(--accent)',
                          color: isFollowing ? 'var(--text-primary)' : '#FFFFFF',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {isFollowing ? <UserCheck size={13} /> : <UserPlus size={13} />}
                        <span>{isFollowing ? 'Following' : followsMe ? 'Follow Back' : 'Follow'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onClose()
                          if (onStartDm) onStartDm(profile.username)
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '7px 14px',
                          borderRadius: 'var(--radius-pill)',
                          border: '1px solid var(--border-hairline)',
                          backgroundColor: 'var(--bg-surface-raised)',
                          color: 'var(--text-primary)',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <MessageSquare size={13} />
                        <span>Message</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setReportOpen(true)}
                        title="Report user"
                        style={{
                          padding: '7px',
                          borderRadius: '50%',
                          border: '1px solid var(--border-hairline)',
                          backgroundColor: 'transparent',
                          color: 'var(--text-dim)',
                          cursor: 'pointer',
                        }}
                      >
                        <Flag size={13} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (isBlocked) dataService.unblockUser(profile.username)
                          else {
                            dataService.blockUser(profile.username)
                            onClose()
                          }
                        }}
                        title={isBlocked ? 'Unblock user' : 'Block user'}
                        style={{
                          padding: '7px',
                          borderRadius: '50%',
                          border: '1px solid var(--border-hairline)',
                          backgroundColor: 'transparent',
                          color: 'var(--text-dim)',
                          cursor: 'pointer',
                        }}
                      >
                        <Ban size={13} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Instagram Counts Row: Posts | Followers | Following | Friends */}
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '12px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setListView(null)
                    setActiveTab('posts')
                  }}
                  style={{ background: 'transparent', border: 'none', padding: 0, fontSize: '13.5px', color: 'var(--text-secondary)', cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>{userPosts.length}</strong> posts
                </button>
                <button
                  type="button"
                  onClick={() => setListView(listView === 'followers' ? null : 'followers')}
                  style={{ background: 'transparent', border: 'none', padding: 0, fontSize: '13.5px', color: 'var(--text-secondary)', cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>{followers.length}</strong> followers
                </button>
                <button
                  type="button"
                  onClick={() => setListView(listView === 'following' ? null : 'following')}
                  style={{ background: 'transparent', border: 'none', padding: 0, fontSize: '13.5px', color: 'var(--text-secondary)', cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>{following.length}</strong> following
                </button>
                <button
                  type="button"
                  onClick={() => setListView(listView === 'friends' ? null : 'friends')}
                  style={{ background: 'transparent', border: 'none', padding: 0, fontSize: '13.5px', color: 'var(--text-secondary)', cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>{mutualFriends.length}</strong> friends
                </button>
              </div>

              {/* Bio & Status */}
              {profile.bio && (
                <p style={{ fontSize: '13px', color: 'var(--text-primary)', margin: '0 0 8px', lineHeight: 1.5 }}>
                  {profile.bio}
                </p>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                {profile.headline && (
                  <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '4px', marginRight: '6px' }}>
                    <Briefcase size={12} color="var(--agent-student)" /> {profile.headline}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleToggleCollab}
                  disabled={!isOwn}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 9px',
                    borderRadius: '999px',
                    border: profile.openToCollaborate ? '1px solid var(--status-ok)' : '1px solid var(--border-hairline)',
                    backgroundColor: profile.openToCollaborate ? 'var(--status-ok-bg)' : 'var(--bg-surface-raised)',
                    color: profile.openToCollaborate ? 'var(--status-ok)' : 'var(--text-dim)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: isOwn ? 'pointer' : 'default',
                  }}
                >
                  {profile.openToCollaborate && <Check size={10} />}
                  <span>{profile.openToCollaborate ? 'Open to collaborate' : 'Not seeking collab'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Followers / Following / Friends List Drawer */}
          {listView && (
            <div
              style={{
                marginBottom: '18px',
                padding: '14px',
                borderRadius: '14px',
                backgroundColor: 'var(--bg-surface-raised)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {[
                    { id: 'followers', label: `Followers (${followers.length})` },
                    { id: 'following', label: `Following (${following.length})` },
                    { id: 'friends', label: `Friends (${mutualFriends.length})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setListView(tab.id)}
                      style={{
                        padding: '5px 11px',
                        borderRadius: '999px',
                        border: listView === tab.id ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                        backgroundColor: listView === tab.id ? 'var(--accent-light)' : 'var(--bg-surface)',
                        color: listView === tab.id ? 'var(--accent)' : 'var(--text-secondary)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setListView(null)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: '11.5px', fontWeight: 600 }}
                >
                  Close
                </button>
              </div>

              <div style={{ position: 'relative', marginBottom: '10px' }}>
                <Search size={13} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
                <input
                  type="text"
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  placeholder={`Filter ${listView}...`}
                  style={{
                    width: '100%',
                    padding: '7px 10px 7px 30px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                    outline: 'none',
                  }}
                />
              </div>

              {listItems.length === 0 ? (
                <div style={{ fontSize: '12px', color: 'var(--text-dim)', padding: '12px', textAlign: 'center' }}>
                  No users found in {listView}.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '260px', overflowY: 'auto' }}>
                  {listItems.map((uname) => renderUserListRow(uname))}
                </div>
              )}
            </div>
          )}

          {/* Edit Profile Form */}
          {editing && isOwn && (
            <form
              onSubmit={handleSaveEdit}
              style={{
                marginBottom: '20px',
                padding: '16px',
                borderRadius: '14px',
                backgroundColor: 'var(--bg-surface-raised)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>Edit Profile</span>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '5px 11px',
                    borderRadius: '999px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Camera size={12} />
                  <span>{editForm.avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-dim)', marginBottom: '4px' }}>
                    Name
                  </label>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    placeholder="Display Name"
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-dim)', marginBottom: '4px' }}>
                    Username
                  </label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <span style={{ position: 'absolute', left: '10px', fontSize: '12.5px', fontWeight: 700, color: 'var(--text-dim)', pointerEvents: 'none' }}>@</span>
                    <input
                      type="text"
                      aria-label="Username"
                      value={editForm.username}
                      onChange={(e) => setEditForm({ ...editForm, username: e.target.value.toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_.]/g, '').slice(0, 24) })}
                      placeholder="username"
                      style={{ width: '100%', padding: '8px 10px 8px 24px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px', fontWeight: 600 }}
                    />
                  </div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  type="text"
                  value={editForm.college}
                  onChange={(e) => setEditForm({ ...editForm, college: e.target.value })}
                  placeholder="College"
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
                />
                <input
                  type="text"
                  value={editForm.branch}
                  onChange={(e) => setEditForm({ ...editForm, branch: e.target.value })}
                  placeholder="Branch (e.g. CSE, AI & DS)"
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  type="text"
                  value={editForm.year}
                  onChange={(e) => setEditForm({ ...editForm, year: e.target.value })}
                  placeholder="Year (e.g. 3rd Year)"
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
                />
                <input
                  type="text"
                  value={editForm.headline}
                  onChange={(e) => setEditForm({ ...editForm, headline: e.target.value })}
                  placeholder="Headline (e.g. ML & Robotics builder)"
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
                />
              </div>
              <textarea
                rows={2}
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                placeholder="Bio (no phone numbers or home addresses)"
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px', fontFamily: 'inherit' }}
              />
              <input
                type="text"
                value={editForm.interests}
                onChange={(e) => setEditForm({ ...editForm, interests: e.target.value })}
                placeholder="Interests (comma-separated)"
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              />
              <input
                type="text"
                value={editForm.achievements}
                onChange={(e) => setEditForm({ ...editForm, achievements: e.target.value })}
                placeholder="Achievements (comma-separated)"
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              />
              {editError && <div style={{ color: '#DC2626', fontSize: '12px', fontWeight: 600 }}>{editError}</div>}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '7px 13px',
                    borderRadius: 'var(--radius-pill)',
                    border: '1px solid rgba(220, 38, 38, 0.35)',
                    backgroundColor: 'rgba(220, 38, 38, 0.08)',
                    color: '#DC2626',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Trash2 size={12} />
                  <span>Delete Account</span>
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: 'var(--radius-pill)', border: 'none', backgroundColor: 'var(--accent)', color: '#FFFFFF', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Profile
                </button>
              </div>
            </form>
          )}

          {/* Highlights: Interests & Achievements pills */}
          {(profile.interests?.length > 0 || profile.achievements?.length > 0) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px', alignItems: 'center' }}>
              {(profile.interests || []).map((it) => (
                <span
                  key={it}
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '3px 9px',
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: 'var(--bg-surface-raised)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  #{it}
                </span>
              ))}
              {(profile.achievements || []).map((ach, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '3px 9px',
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: 'var(--bg-surface-raised)',
                    color: 'var(--accent)',
                    border: '1px solid var(--border-hairline)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Award size={10} /> {ach}
                </span>
              ))}
            </div>
          )}

          {/* Instagram-style Content Tabs */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', borderBottom: '1px solid var(--border-hairline)', paddingBottom: '10px', marginBottom: '14px' }}>
            <button
              type="button"
              onClick={() => setActiveTab('posts')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 14px',
                borderRadius: 'var(--radius-pill)',
                border: activeTab === 'posts' ? '1px solid var(--accent)' : '1px solid transparent',
                backgroundColor: activeTab === 'posts' ? 'var(--accent-light)' : 'transparent',
                color: activeTab === 'posts' ? 'var(--accent)' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Grid size={13} />
              <span>Posts ({userPosts.length})</span>
            </button>

            {isOwn && (
              <button
                type="button"
                onClick={() => setActiveTab('saved')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-pill)',
                  border: activeTab === 'saved' ? '1px solid var(--accent)' : '1px solid transparent',
                  backgroundColor: activeTab === 'saved' ? 'var(--accent-light)' : 'transparent',
                  color: activeTab === 'saved' ? 'var(--accent)' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Bookmark size={13} />
                <span>Saved ({savedPosts.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('projects')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 14px',
                borderRadius: 'var(--radius-pill)',
                border: activeTab === 'projects' ? '1px solid var(--accent)' : '1px solid transparent',
                backgroundColor: activeTab === 'projects' ? 'var(--accent-light)' : 'transparent',
                color: activeTab === 'projects' ? 'var(--accent)' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Briefcase size={13} />
              <span>Projects ({profile.projects?.length || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('discover')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 14px',
                borderRadius: 'var(--radius-pill)',
                border: activeTab === 'discover' ? '1px solid var(--accent)' : '1px solid transparent',
                backgroundColor: activeTab === 'discover' ? 'var(--accent-light)' : 'transparent',
                color: activeTab === 'discover' ? 'var(--accent)' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Users size={13} />
              <span>People ({allProfiles.filter((p) => p.username !== currentUsername).length})</span>
            </button>
          </div>

          {activeTab === 'posts' && (
            userPosts.length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-dim)', border: '1px dashed var(--border-hairline)', borderRadius: '12px' }}>
                No community posts yet.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
                {userPosts.map(renderPostGridCard)}
              </div>
            )
          )}

          {activeTab === 'saved' && isOwn && (
            savedPosts.length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-dim)', border: '1px dashed var(--border-hairline)', borderRadius: '12px' }}>
                No saved posts yet. Tap Save on any feed post to bookmark it here.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
                {savedPosts.map(renderPostGridCard)}
              </div>
            )
          )}

          {activeTab === 'projects' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {(profile.projects || []).map((proj, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface-raised)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>{proj.title}</div>
                    {proj.desc && <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>{proj.desc}</div>}
                  </div>
                  {proj.link && (
                    <a
                      href={proj.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', fontWeight: 700, color: 'var(--accent)', textDecoration: 'none', flexShrink: 0 }}
                    >
                      <span>Repo / Demo</span>
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              ))}

              {isOwn && (
                <form
                  onSubmit={handleAddProject}
                  style={{
                    padding: '12px',
                    borderRadius: '12px',
                    border: '1px dashed var(--border-hairline)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)' }}>Add a Project</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <input
                      type="text"
                      value={newProjTitle}
                      onChange={(e) => setNewProjTitle(e.target.value)}
                      placeholder="Project title"
                      style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
                    />
                    <input
                      type="url"
                      value={newProjLink}
                      onChange={(e) => setNewProjLink(e.target.value)}
                      placeholder="https://github.com/..."
                      style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      value={newProjDesc}
                      onChange={(e) => setNewProjDesc(e.target.value)}
                      placeholder="One-line summary"
                      style={{ flex: 1, padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', fontSize: '12px' }}
                    />
                    <button
                      type="submit"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '7px 14px', borderRadius: 'var(--radius-pill)', border: 'none', backgroundColor: 'var(--agent-student)', color: '#FFFFFF', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      <Plus size={13} /> Add
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {activeTab === 'discover' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
                <input
                  type="text"
                  value={discoverSearch}
                  onChange={(e) => setDiscoverSearch(e.target.value)}
                  placeholder="Search Belagavi people by name, @username, college, or interest..."
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 30px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface-raised)',
                    color: 'var(--text-primary)',
                    fontSize: '12.5px',
                    outline: 'none',
                  }}
                />
              </div>

              {filteredDiscoverPeople.length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-dim)' }}>
                  No matching people found.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
                  {filteredDiscoverPeople.map((p) => renderUserListRow(p.username))}
                </div>
              )}
            </div>
          )}

          {/* Account Actions & Delete Account on Own Profile */}
          {isOwn && (
            <div style={{ marginTop: '20px', paddingTop: '12px', borderTop: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {confirmDelete && (
                <div
                  role="alertdialog"
                  aria-label="Confirm delete account"
                  style={{
                    padding: '12px 14px',
                    borderRadius: '12px',
                    border: '1px solid rgba(220, 38, 38, 0.45)',
                    backgroundColor: 'rgba(220, 38, 38, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#B91C1C' }}>
                    Permanently delete @{profile.username} &amp; all your posts, chats, and follows?
                  </span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 'var(--radius-pill)',
                        border: '1px solid var(--border-hairline)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          dataService.deleteProfile(profile.username)
                          setConfirmDelete(false)
                          onClose()
                        } catch (err) {
                          setEditError(err?.message || 'Unable to delete account.')
                        }
                      }}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 'var(--radius-pill)',
                        border: 'none',
                        backgroundColor: '#DC2626',
                        color: '#FFFFFF',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Confirm Delete
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '11px', color: 'var(--text-dim)' }}>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      dataService.signOutCurrentUser()
                    }}
                    style={{
                      padding: '3px 9px',
                      borderRadius: 'var(--radius-pill)',
                      border: '1px solid var(--accent)',
                      backgroundColor: 'var(--accent-light)',
                      color: 'var(--accent)',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    + New User
                  </button>
                </div>

                {!confirmDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '4px 10px',
                      borderRadius: 'var(--radius-pill)',
                      border: '1px solid rgba(220, 38, 38, 0.35)',
                      backgroundColor: 'rgba(220, 38, 38, 0.08)',
                      color: '#DC2626',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={11} />
                    <span>Delete Account</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <ReportDialog
        isOpen={reportOpen}
        targetType="profile"
        targetId={profile.username}
        targetLabel={`@${profile.username} (${profile.name})`}
        onClose={() => setReportOpen(false)}
      />
    </div>
  )
}
