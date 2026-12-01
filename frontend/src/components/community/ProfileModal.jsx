import React, { useState, useEffect } from 'react'
import {
  X,
  MessageSquare,
  UserPlus,
  UserCheck,
  Edit3,
  Briefcase,
  Award,
  ExternalLink,
  Flag,
  Ban,
  Check,
  Plus,
  Database,
  Shield,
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
  onOpenDataVault,
}) {
  const [tick, setTick] = useState(0)
  const [activeTab, setActiveTab] = useState('posts') // 'posts' | 'projects'
  const [listView, setListView] = useState(null) // null | 'followers' | 'following'
  const [editing, setEditing] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)

  // Edit form state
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
    setEditing(false)
    setEditError('')
  }, [username, isOpen])

  if (!isOpen || !username) return null

  const currentUsername = dataService.getCurrentUsername()
  const profile = dataService.getProfile(username)
  if (!profile) return null

  const isOwn = currentUsername === profile.username
  const followers = dataService.getFollowers(profile.username)
  const following = dataService.getFollowing(profile.username)
  const isFollowing = dataService.isFollowing(profile.username)
  const isBlocked = dataService.getBlockedUsers().includes(profile.username)
  const userPosts = dataService.listPosts({ author: profile.username })

  const startEdit = () => {
    setEditForm({
      name: profile.name,
      branch: profile.branch,
      year: profile.year,
      college: profile.college,
      headline: profile.headline || '',
      bio: profile.bio || '',
      skills: (profile.skills || []).join(', '),
      interests: (profile.interests || []).join(', '),
      achievements: (profile.achievements || []).join(', '),
      openToCollaborate: Boolean(profile.openToCollaborate),
    })
    setEditing(true)
  }

  const handleSaveEdit = (e) => {
    e.preventDefault()
    setEditError('')
    try {
      dataService.updateProfile(profile.username, {
        name: editForm.name,
        branch: editForm.branch,
        year: editForm.year,
        college: editForm.college,
        headline: editForm.headline,
        bio: editForm.bio,
        skills: editForm.skills.split(',').map((s) => s.trim()).filter(Boolean),
        interests: editForm.interests.split(',').map((s) => s.trim()).filter(Boolean),
        achievements: editForm.achievements.split(',').map((s) => s.trim()).filter(Boolean),
        openToCollaborate: editForm.openToCollaborate,
      })
      setEditing(false)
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
          maxWidth: '720px',
          maxHeight: '92vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.35)',
        }}
      >
        {/* Top bar */}
        <div
          style={{
            padding: '16px 22px',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
              @{profile.username}
            </span>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {isOwn && onOpenDataVault && (
              <button
                type="button"
                onClick={onOpenDataVault}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 11px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-secondary)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Database size={12} /> Data Vault
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile"
              style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '4px' }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div style={{ padding: '22px' }}>
          {/* Instagram-style Profile Header */}
          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: '20px' }}>
            <UserAvatar username={profile.username} size={76} showOnlineDot />

            <div style={{ flex: 1, minWidth: '220px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                    {profile.name}
                  </h2>
                  <div style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
                    {profile.branch} · {profile.year} · {profile.college}
                  </div>
                </div>

                {/* Action buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {isOwn ? (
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
                      <span>{editing ? 'Cancel Edit' : 'Edit Profile'}</span>
                    </button>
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
                        <span>{isFollowing ? 'Following' : 'Follow'}</span>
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
                          border: '1px solid var(--agent-student-border)',
                          backgroundColor: 'var(--agent-student-bg)',
                          color: 'var(--agent-student)',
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

              {/* Instagram stats row */}
              <div style={{ display: 'flex', gap: '20px', marginBottom: '12px' }}>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>{userPosts.length}</strong> posts
                </div>
                <button
                  type="button"
                  onClick={() => setListView(listView === 'followers' ? null : 'followers')}
                  style={{ background: 'transparent', border: 'none', padding: 0, fontSize: '13px', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>{followers.length}</strong> followers
                </button>
                <button
                  type="button"
                  onClick={() => setListView(listView === 'following' ? null : 'following')}
                  style={{ background: 'transparent', border: 'none', padding: 0, fontSize: '13px', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>{following.length}</strong> following
                </button>
              </div>

              {profile.bio && (
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                  {profile.bio}
                </p>
              )}
            </div>
          </div>

          {/* Followers / Following Drawer */}
          {listView && (
            <div
              style={{
                marginBottom: '18px',
                padding: '14px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface-raised)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-dim)' }}>
                  {listView} ({listView === 'followers' ? followers.length : following.length})
                </span>
                <button
                  type="button"
                  onClick={() => setListView(null)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: '11px' }}
                >
                  Close
                </button>
              </div>
              {(listView === 'followers' ? followers : following).length === 0 ? (
                <div style={{ fontSize: '12px', color: 'var(--text-dim)' }}>No users here yet.</div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  {(listView === 'followers' ? followers : following).map((uname) => (
                    <div
                      key={uname}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <UserAvatar
                        username={uname}
                        size={24}
                        showName
                        showHandle
                        onClickProfile={(u) => {
                          setListView(null)
                          onOpenProfile(u)
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Edit Form */}
          {editing && isOwn && (
            <form
              onSubmit={handleSaveEdit}
              style={{
                marginBottom: '20px',
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface-raised)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  placeholder="Display Name"
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
                />
                <input
                  type="text"
                  value={editForm.college}
                  onChange={(e) => setEditForm({ ...editForm, college: e.target.value })}
                  placeholder="College"
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
                />
              </div>
              <input
                type="text"
                value={editForm.headline}
                onChange={(e) => setEditForm({ ...editForm, headline: e.target.value })}
                placeholder="LinkedIn-style headline (e.g. ML & Robotics builder)"
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              />
              <textarea
                rows={2}
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                placeholder="Bio (no phone numbers or home addresses)"
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px', fontFamily: 'inherit' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  type="text"
                  value={editForm.skills}
                  onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })}
                  placeholder="Skills (comma-separated)"
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
                />
                <input
                  type="text"
                  value={editForm.interests}
                  onChange={(e) => setEditForm({ ...editForm, interests: e.target.value })}
                  placeholder="Interests (comma-separated)"
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
                />
              </div>
              <input
                type="text"
                value={editForm.achievements}
                onChange={(e) => setEditForm({ ...editForm, achievements: e.target.value })}
                placeholder="Achievements (comma-separated)"
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '12.5px' }}
              />
              {editError && <div style={{ color: '#DC2626', fontSize: '12px', fontWeight: 600 }}>{editError}</div>}
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: 'var(--radius-pill)', border: 'none', backgroundColor: 'var(--accent)', color: '#FFFFFF', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Profile
                </button>
              </div>
            </form>
          )}

          {/* LinkedIn-style Block: Headline, Open to Collaborate, Skills, Experience, Achievements */}
          <div
            style={{
              padding: '16px 18px',
              borderRadius: 'var(--radius-lg)',
              backgroundColor: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              marginBottom: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Briefcase size={15} color="var(--agent-student)" />
                <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {profile.headline || `${profile.branch} Student`}
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleCollab}
                disabled={!isOwn}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-pill)',
                  border: profile.openToCollaborate ? '1px solid var(--status-ok)' : '1px solid var(--border-hairline)',
                  backgroundColor: profile.openToCollaborate ? 'var(--status-ok-bg)' : 'var(--bg-surface)',
                  color: profile.openToCollaborate ? 'var(--status-ok)' : 'var(--text-dim)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: isOwn ? 'pointer' : 'default',
                }}
              >
                {profile.openToCollaborate && <Check size={11} />}
                <span>{profile.openToCollaborate ? 'Open to collaborate' : 'Not seeking collab'}</span>
              </button>
            </div>

            {profile.skills?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {profile.skills.map((s) => (
                  <span
                    key={s}
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '3px 9px',
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: 'var(--agent-student-bg)',
                      color: 'var(--agent-student)',
                      border: '1px solid var(--agent-student-border)',
                    }}
                  >
                    {s}
                  </span>
                ))}
                {(profile.interests || []).map((it) => (
                  <span
                    key={it}
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '3px 9px',
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    #{it}
                  </span>
                ))}
              </div>
            )}

            {profile.experience?.length > 0 && (
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Experience:</strong>{' '}
                {profile.experience.map((ex, i) => `${ex.role} @ ${ex.org} (${ex.period})`).join(' · ')}
              </div>
            )}

            {profile.achievements?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                <Award size={14} color="var(--accent)" />
                {profile.achievements.map((ach, i) => (
                  <span key={i} style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                    {ach}{i < profile.achievements.length - 1 ? ' · ' : ''}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Tabs: Posts | Projects */}
          <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-hairline)', paddingBottom: '10px', marginBottom: '14px' }}>
            <button
              type="button"
              onClick={() => setActiveTab('posts')}
              style={{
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
              Posts ({userPosts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('projects')}
              style={{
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
              Projects ({profile.projects?.length || 0})
            </button>
          </div>

          {activeTab === 'posts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {userPosts.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-dim)', border: '1px dashed var(--border-hairline)', borderRadius: 'var(--radius-md)' }}>
                  No community posts yet.
                </div>
              ) : (
                userPosts.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-hairline)',
                      backgroundColor: 'var(--bg-surface-raised)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>
                      <span style={{ textTransform: 'uppercase', fontWeight: 700 }}>{p.type}</span>
                      <span>{p.area || 'Belagavi'} · {p.status}</span>
                    </div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>{p.title}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{p.body}</div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'projects' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {(profile.projects || []).map((proj, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-md)',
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
                    borderRadius: 'var(--radius-md)',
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

          {/* Quick Account Switcher on Own Profile (for testing member/mod/admin roles) */}
          {isOwn && (
            <div style={{ marginTop: '20px', paddingTop: '12px', borderTop: '1px solid var(--border-hairline)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '11px', color: 'var(--text-dim)' }}>
              <span>Active role: <strong style={{ color: 'var(--text-primary)' }}>{profile.role}</strong></span>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {['aarav_k', 'diya_deshpande', 'kavya_angadi'].map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => {
                      dataService.switchCurrentUser(u)
                      onOpenProfile(u)
                    }}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 'var(--radius-pill)',
                      border: '1px solid var(--border-hairline)',
                      backgroundColor: 'var(--bg-surface-raised)',
                      color: 'var(--text-secondary)',
                      fontSize: '10.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Switch to @{u}
                  </button>
                ))}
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
