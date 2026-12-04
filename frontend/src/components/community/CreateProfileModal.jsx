import React, { useState } from 'react'
import { UserPlus, ArrowRight, Upload, ChevronDown, ChevronUp } from 'lucide-react'
import { dataService } from '../../services/dataService.js'

const COLLEGES = [
  'KLE Technological University',
  'KLS Gogte Institute of Technology (GIT)',
  'SGBIT Belagavi',
  'VTU Jnana Sangama',
  'Jain College of Engineering (JCE)',
  'Angadi Institute of Technology (AITM)',
  'KLE JNMC / BIMS Belagavi',
  'Belagavi Resident / Other',
]

export default function CreateProfileModal({ isOpen, onComplete }) {
  const [username, setUsername] = useState('')
  const [name, setName] = useState('')
  const [college, setCollege] = useState('Belagavi')
  const [showMore, setShowMore] = useState(false)
  const [branch, setBranch] = useState('Computer Science & Engineering')
  const [year, setYear] = useState('3rd Year')
  const [skills, setSkills] = useState('')
  const [interests, setInterests] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [confirmed18Plus, setConfirmed18Plus] = useState(true)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 400000) {
      setError('Please choose a photo under 400 KB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarUrl(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    try {
      const profile = dataService.createProfile({
        username,
        name,
        college,
        branch,
        year,
        skills,
        interests,
        bio,
        avatarUrl,
        confirmed18Plus,
      })
      if (onComplete) onComplete(profile)
    } catch (err) {
      setError(err.message || 'Could not create profile.')
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '9px 12px',
    borderRadius: '10px',
    border: '1px solid var(--border-hairline)',
    backgroundColor: 'var(--bg-surface-raised)',
    color: 'var(--text-primary)',
    fontSize: '13px',
    outline: 'none',
    fontFamily: 'inherit',
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create your profile"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10060,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          maxHeight: '92vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: '20px',
          padding: '24px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.35)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '11px',
              backgroundColor: 'var(--accent-light)',
              color: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <UserPlus size={19} />
          </div>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '21px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              Create your profile
            </h2>
            <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '1px' }}>
              Pick a username to join Belagavi posts, friends &amp; chat
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label htmlFor="cp-username" style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Username *
              </label>
              <input
                id="cp-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="diya_k"
                style={inputStyle}
              />
            </div>

            <div>
              <label htmlFor="cp-name" style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Full Name *
              </label>
              <input
                id="cp-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Diya Kulkarni"
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label htmlFor="cp-bio" style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Bio
            </label>
            <textarea
              id="cp-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="A quick line about what you are into, building, or looking for in Belagavi..."
              style={{ ...inputStyle, resize: 'vertical', minHeight: '58px' }}
            />
          </div>

          {/* Photo + Optional Details Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                <Upload size={12} />
                <span>{avatarUrl ? 'Photo added' : 'Add photo'}</span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
              </label>
              {avatarUrl && (
                <img src={avatarUrl} alt="Preview" style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }} />
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowMore((s) => !s)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
                padding: '4px 6px',
              }}
            >
              <span>{showMore ? 'Hide details' : 'Add campus & skills'}</span>
              {showMore ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>

          {showMore && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px', borderRadius: '12px', backgroundColor: 'var(--bg-surface-raised)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.8fr', gap: '8px' }}>
                <input
                  id="cp-branch"
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="Branch / Dept"
                  style={{ ...inputStyle, backgroundColor: 'var(--bg-surface)', fontSize: '12px' }}
                />
                <select
                  id="cp-year"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  style={{ ...inputStyle, backgroundColor: 'var(--bg-surface)', fontSize: '12px' }}
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="PG / Alumni">PG / Alumni</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input
                  id="cp-skills"
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="Skills (React, Python...)"
                  style={{ ...inputStyle, backgroundColor: 'var(--bg-surface)', fontSize: '12px' }}
                />
                <input
                  id="cp-interests"
                  type="text"
                  value={interests}
                  onChange={(e) => setInterests(e.target.value)}
                  placeholder="Interests (Music, Sports...)"
                  style={{ ...inputStyle, backgroundColor: 'var(--bg-surface)', fontSize: '12px' }}
                />
              </div>
              <select
                id="cp-college"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                style={{ ...inputStyle, backgroundColor: 'var(--bg-surface)', fontSize: '12px' }}
              >
                <option value="Belagavi">Campus / Area (optional)</option>
                {COLLEGES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          )}

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '11.5px',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={confirmed18Plus}
              onChange={(e) => setConfirmed18Plus(e.target.checked)}
            />
            <span>I am 18+ and agree to keep meetups public &amp; respectful.</span>
          </label>

          {error && (
            <div role="alert" style={{ fontSize: '12px', color: '#DC2626', fontWeight: 600 }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            style={{
              width: '100%',
              padding: '11px 18px',
              borderRadius: '999px',
              border: 'none',
              backgroundColor: 'var(--accent)',
              color: '#FFFFFF',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <span>Continue</span>
            <ArrowRight size={15} />
          </button>

          {/* Compact Quick Sign-In */}
          <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px', color: 'var(--text-dim)' }}>
            <span>Quick demo sign-in:</span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {dataService.listProfiles().slice(0, 4).map((p) => (
                <button
                  key={p.username}
                  type="button"
                  onClick={() => {
                    const entered = dataService.switchCurrentUser(p.username)
                    if (onComplete) onComplete(entered)
                  }}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface-raised)',
                    color: 'var(--text-primary)',
                    fontWeight: 700,
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  @{p.username}
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
