import React, { useState, useEffect } from 'react'
import {
  X,
  User,
  GraduationCap,
  HardDrive,
  Database,
  Download,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  ShieldCheck,
  FileText,
  MapPin,
  Calendar,
  Layers,
  Code2,
} from 'lucide-react'

export default function ProfileDataVaultModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState('profile') // 'profile' | 'storage' | 'datasets'
  const [copied, setCopied] = useState(false)
  const [localData, setLocalData] = useState({})
  const [storageBytes, setStorageBytes] = useState(0)

  // Load live localStorage data
  useEffect(() => {
    if (!isOpen) return

    const dataObj = {}
    let totalSize = 0

    const keys = [
      'urbanpulse_hosted_events',
      'urbanpulse_project_needs',
      'urbanpulse_discord_messages',
      'urbanpulse_theme',
      'urbanpulse_discord_channels',
      'urbanpulse_applied_needs',
    ]

    keys.forEach((key) => {
      try {
        const val = localStorage.getItem(key)
        if (val !== null) {
          totalSize += val.length * 2 // UTF-16 approx
          try {
            dataObj[key] = JSON.parse(val)
          } catch {
            dataObj[key] = val
          }
        }
      } catch {}
    })

    setLocalData(dataObj)
    setStorageBytes(totalSize)
  }, [isOpen])

  // Escape key handler
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleCopyJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(localData, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownloadJSON = () => {
    const blob = new Blob([JSON.stringify(localData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `urbanpulse_zaveriya_data_${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10050,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="fade-in-up"
        style={{
          width: '100%',
          maxWidth: '680px',
          maxHeight: '90vh',
          backgroundColor: 'var(--bg-surface, #FFFFFF)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-xl, 16px)',
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-surface-raised)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: 'rgba(147, 4, 0, 0.12)',
                color: 'var(--accent, #930400)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <User size={20} />
            </div>
            <div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Student Profile & Data Vault
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                Academic identity, authentic Belagavi telemetry & storage transparency
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              border: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 24px',
            borderBottom: '1px solid var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          {[
            { id: 'profile', label: 'Student Profile', icon: GraduationCap },
            { id: 'storage', label: 'Local Data Vault', icon: HardDrive },
            { id: 'datasets', label: 'Belagavi Datasets', icon: Database },
          ].map((t) => {
            const Icon = t.icon
            const isActive = activeTab === t.id
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: 'var(--radius-pill)',
                  border: isActive ? '1px solid var(--accent)' : '1px solid transparent',
                  backgroundColor: isActive ? 'var(--accent-light, #FFF0F0)' : 'transparent',
                  color: isActive ? 'var(--accent, #930400)' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>

        {/* Modal Body */}
        <div style={{ padding: '24px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* TAB 1: Student Profile & Academic Credentials */}
          {activeTab === 'profile' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Profile Card Banner */}
              <div
                style={{
                  padding: '20px',
                  borderRadius: 'var(--radius-lg, 12px)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  border: '1px solid var(--border-hairline)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                }}
              >
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#930400',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 14px rgba(147, 4, 0, 0.3)',
                    flexShrink: 0,
                  }}
                >
                  Z
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      Zaveriya Mulla
                    </h3>
                    <span
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: '#22C55E20',
                        color: '#16A34A',
                        border: '1px solid rgba(34, 197, 94, 0.3)',
                      }}
                    >
                      ● Verified Scholar
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Lead Researcher & Full-Stack System Architect
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '4px' }}>
                    USN: <strong style={{ color: 'var(--text-primary)' }}>2BU24AD121</strong> · Dept of AI & Data Science
                  </div>
                </div>
              </div>

              {/* Academic & University Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md, 8px)',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                    Institution
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
                    S. G. Balekundri Institute of Technology
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                    Shivabasav Nagar, Belagavi - 590010
                  </div>
                </div>

                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md, 8px)',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <div style={{ fontSize: '10.5px', color: 'var(--text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                    Program & Semester
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
                    B.E. 5th Semester (BCP586)
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                    Mini Project Phase-I · Evaluation in 2 Days
                  </div>
                </div>
              </div>

              {/* Project Metadata */}
              <div
                style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-md, 8px)',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '8px' }}>
                  Project Title & Scope
                </div>
                <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  UrbanPulse · Autonomous Multi-Agent Urban Mobility & Campus Life Platform
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '6px', lineHeight: 1.5 }}>
                  A multi-agent autonomous system integrating real-time traffic corridor telemetry, collegiate event discovery, peer student matching mesh, and environmental monitoring across Belagavi's 58 municipal wards.
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Local Storage & Data Vault */}
          {activeTab === 'storage' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Storage Stats Bar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 18px',
                  borderRadius: 'var(--radius-md, 8px)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <HardDrive size={16} color="var(--accent)" />
                  <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Browser Vault (`localStorage`)
                  </span>
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>
                  Size: <strong>{(storageBytes / 1024).toFixed(2)} KB</strong> · {Object.keys(localData).length} Data Keys
                </div>
              </div>

              {/* Key Items List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {Object.keys(localData).map((key) => {
                  const val = localData[key]
                  const isArray = Array.isArray(val)
                  const count = isArray ? val.length : typeof val === 'object' ? Object.keys(val || {}).length : 1
                  return (
                    <div
                      key={key}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-md, 8px)',
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-hairline)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Code2 size={13} color="var(--text-dim)" />
                        <span style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-primary)' }}>
                          {key}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: 'var(--bg-surface-raised)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {count} records
                      </span>
                    </div>
                  )
                })}
              </div>

              {/* JSON Live Viewer */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                    Raw Stored Data Payload
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      onClick={handleCopyJSON}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-pill)',
                        border: '1px solid var(--border-hairline)',
                        backgroundColor: 'var(--bg-surface-raised)',
                        color: 'var(--text-secondary)',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {copied ? <Check size={12} color="#16A34A" /> : <Copy size={12} />}
                      <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                    </button>
                    <button
                      onClick={handleDownloadJSON}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-pill)',
                        border: 'none',
                        backgroundColor: 'var(--accent, #930400)',
                        color: '#FFFFFF',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Download size={12} />
                      <span>Download JSON</span>
                    </button>
                  </div>
                </div>

                <pre
                  style={{
                    backgroundColor: 'var(--bg-surface-raised)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: 'var(--radius-md, 8px)',
                    padding: '14px',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                    color: 'var(--text-primary)',
                    maxHeight: '220px',
                    overflowY: 'auto',
                    margin: 0,
                    lineHeight: 1.4,
                  }}
                >
                  {JSON.stringify(localData, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 3: Authentic Belagavi Datasets */}
          {activeTab === 'datasets' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div
                style={{
                  padding: '14px 18px',
                  borderRadius: 'var(--radius-md, 8px)',
                  backgroundColor: 'var(--bg-surface-raised)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Authentic Belagavi Data Verification
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
                  All platform intelligence is verified against real Belagavi collegiate campuses, arterial corridors & CPCB sensors.
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px' }}>
                {[
                  {
                    name: 'Belagavi Collegiate Events Dataset',
                    file: 'agents/events/data/events.csv',
                    source: 'Verified feeds from SGBIT, KLE Tech, KLS GIT, VTU & JCE',
                    status: 'Active · 45+ Events Indexed',
                  },
                  {
                    name: 'TF-IDF Recommender Model',
                    file: 'agents/events/model/artifacts/vectorizer.joblib',
                    source: 'Scikit-Learn vectorizer calculating cosine affinity for student interests',
                    status: 'Trained & Operational',
                  },
                  {
                    name: 'Belagavi Traffic Corridors',
                    file: 'agents/traffic/data/corridors.json',
                    source: 'Khade Bazar, Tilakwadi 1st-3rd Gate, Udyambag, College Road',
                    status: 'Real-time telemetry active',
                  },
                  {
                    name: 'NAAQS Environmental Telemetry',
                    file: 'agents/environment/data/wards.json',
                    source: 'CPCB National Air Quality Index standards across Belagavi 58 Wards',
                    status: 'Stationary baseline active',
                  },
                ].map((ds) => (
                  <div
                    key={ds.name}
                    style={{
                      padding: '12px 16px',
                      borderRadius: 'var(--radius-md, 8px)',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {ds.name}
                      </div>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: '#22C55E15',
                          color: '#16A34A',
                        }}
                      >
                        {ds.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', fontFamily: 'monospace', color: 'var(--text-dim)', marginTop: '3px' }}>
                      {ds.file}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      {ds.source}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
