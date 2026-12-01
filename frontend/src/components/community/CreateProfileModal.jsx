import React, { useState } from 'react'
import { UserPlus, ShieldCheck, ArrowRight, Upload } from 'lucide-react'
import { dataService } from '../../services/dataService.js'

const COLLEGES = [
  'KLE Technological University',
  'KLS Gogte Institute of Technology (GIT)',
  'SGBIT Belagavi',
  'VTU Jnana Sangama',
  'Jain College of Engineering (JCE)',
  'Angadi Institute of Technology (AITM)',
  'KLE JNMC / BIMS Belagavi',
  'Other Belagavi College / Resident',
]

export default function CreateProfileModal({ isOpen, onComplete }) {
  const [username, setUsername] = useState('')
  const [name, setName] = useState('')
  const [college, setCollege] = useState(COLLEGES[0])
  const [branch, setBranch] = useState('Computer Science & Engineering')
  const [year, setYear] = useState('3rd Year')
  const [skills, setSkills] = useState('React, Python, Machine Learning')
  const [interests, setInterests] = useState('Hackathons, Study Groups, Music')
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
          maxWidth: '540px',
          maxHeight: '92vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-xl)',
          padding: '28px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.35)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              backgroundColor: 'var(--accent-light)',
              color: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UserPlus size={20} />
          </div>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              Create your profile
            </h2>
            <div style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
              Set up your Belagavi student &amp; community identity to post, follow, and DM
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '18px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label htmlFor="cp-username" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Unique Username *
              </label>
              <input
                id="cp-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. diya_k"
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                }}
              />
            </div>

            <div>
              <label htmlFor="cp-name" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Full Name *
              </label>
              <input
                id="cp-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Diya Kulkarni"
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 0.8fr', gap: '10px' }}>
            <div>
              <label htmlFor="cp-college" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                College / Campus
              </label>
              <select
                id="cp-college"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                }}
              >
                {COLLEGES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cp-branch" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Branch / Dept
              </label>
              <input
                id="cp-branch"
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                }}
              />
            </div>
            <div>
              <label htmlFor="cp-year" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Year
              </label>
              <select
                id="cp-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                }}
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="PG / Alumni">PG / Alumni</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label htmlFor="cp-skills" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Skills (comma-separated)
              </label>
              <input
                id="cp-skills"
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="React, Python, Figma"
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                }}
              />
            </div>
            <div>
              <label htmlFor="cp-interests" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Interests (comma-separated)
              </label>
              <input
                id="cp-interests"
                type="text"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="Hackathons, Music, Sports"
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="cp-bio" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Short Bio (optional — never include phone numbers or home addresses)
            </label>
            <textarea
              id="cp-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="What are you building or looking for in Belagavi?"
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface-raised)',
                color: 'var(--text-primary)',
                fontSize: '12.5px',
                fontFamily: 'inherit',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 12px',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface-raised)',
                fontSize: '11.5px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              <Upload size={13} />
              <span>{avatarUrl ? 'Photo uploaded ✓' : 'Optional photo'}</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
            </label>
            {avatarUrl && (
              <img src={avatarUrl} alt="Preview" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
            )}
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: '10px',
              backgroundColor: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              fontSize: '11.5px',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={confirmed18Plus}
              onChange={(e) => setConfirmed18Plus(e.target.checked)}
              style={{ marginTop: '2px' }}
            />
            <span>
              I confirm I am <strong>18+</strong>, will keep meetups at public places, will never post phone numbers or home addresses publicly, and will not resell tickets above face value.
            </span>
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
              borderRadius: 'var(--radius-pill)',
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
            <span>Enter UrbanPulse Community</span>
            <ArrowRight size={15} />
          </button>

          <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '11px', color: 'var(--text-dim)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <ShieldCheck size={12} color="var(--agent-env)" /> Zero-setup local mode active
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => {
                  const p = dataService.switchCurrentUser('aarav_k')
                  if (onComplete) onComplete(p)
                }}
                style={{ background: 'transparent', border: 'none', color: 'var(--agent-student)', fontWeight: 700, fontSize: '11px', cursor: 'pointer' }}
              >
                Demo as @aarav_k (Admin)
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = dataService.switchCurrentUser('diya_deshpande')
                  if (onComplete) onComplete(p)
                }}
                style={{ background: 'transparent', border: 'none', color: 'var(--agent-events)', fontWeight: 700, fontSize: '11px', cursor: 'pointer' }}
              >
                Demo as @diya_deshpande (Mod)
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
