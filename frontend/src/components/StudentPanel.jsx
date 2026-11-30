import React, { useState, useEffect, useRef } from 'react'
import {
  Hash,
  Volume2,
  Video,
  Users,
  Plus,
  Send,
  MessageSquare,
  Share2,
  ExternalLink,
  Mic,
  MicOff,
  Monitor,
  CheckCircle2,
  X,
  Radio,
  Search,
  Sparkles,
  Bot,
  Flame,
  Clock,
  MapPin,
  ChevronRight,
  Shield,
  Hand,
  PhoneCall,
} from 'lucide-react'

// Default Discord channels for Belagavi students
const DEFAULT_CHANNELS = [
  { id: 'find-project-mates', name: 'find-project-mates', type: 'needs', icon: Users, badge: '4 Open Needs', topic: 'Post your project needs or find hackathon teammates across Belagavi colleges' },
  { id: 'general-belagavi', name: 'general-belagavi', type: 'text', icon: Hash, topic: 'General chit-chat, campus fests, and student life in Belagavi' },
  { id: 'ai-data-science', name: 'ai-data-science', type: 'text', icon: Hash, topic: 'Machine learning, neural networks, PyTorch, and SGBIT AI & DS projects' },
  { id: 'ros2-robotics', name: 'ros2-robotics', type: 'text', icon: Hash, topic: 'Autonomous rovers, hardware tinkering, ROS2, and Jetson Nano' },
  { id: 'web-dev-hackers', name: 'web-dev-hackers', type: 'text', icon: Hash, topic: 'React, Node, Vite, Tailwind, and full-stack hackathon prototypes' },
  { id: 'bcp586-mini-project', name: 'bcp586-mini-project', type: 'text', icon: Hash, badge: 'Phase-I', topic: '5th Sem Mini Project Phase-I (BCP586) study circles and documentation' },
  { id: 'live-study-stream', name: 'live-study-stream', type: 'voice', icon: Radio, badge: 'LIVE', isLive: true, topic: 'Open audio & screen share study lounge with Zaveriya & peer devs' },
  { id: 'quiet-focus-room', name: 'quiet-focus-room', type: 'voice', icon: Volume2, topic: 'Silent Pomodoro study session with ambient lo-fi music' },
]

// Pre-seeded project needs / teammate requests
const INITIAL_PROJECT_NEEDS = [
  {
    id: 'need-1',
    title: 'Need 1 Frontend Dev (React/Leaflet) for Smart City Hackathon 2026',
    postedBy: 'Zaveriya Mulla',
    college: 'SGBIT Belagavi · AI & Data Science (5th Sem)',
    avatar: 'Z',
    color: '#930400',
    type: 'Hackathon',
    description: 'Building an autonomous multi-agent urban mobility dashboard with interactive maps and cute mascots. Need someone proficient with React 18, state management, and CSS.',
    skills: ['React', 'Leaflet', 'CSS/Tokens', 'Vite'],
    spotsTotal: 4,
    spotsFilled: 3,
    contactWhatsApp: '918884931201',
    timeAgo: '2h ago',
  },
  {
    id: 'need-2',
    title: 'Looking for ROS2 / Jetson Lead for Autonomous Rover Obstacle Avoidance',
    postedBy: 'Vinod Bhange',
    college: 'KLE Technological University · Robotics Guild',
    avatar: 'V',
    color: '#265B9A',
    type: 'Hardware / Robotics',
    description: 'We have built a 4-wheel differential drive chassis. Need a teammate experienced with ROS2 Humble, LiDAR SLAM, and Jetson Nano deployment.',
    skills: ['ROS2', 'Python', 'LiDAR', 'Jetson'],
    spotsTotal: 3,
    spotsFilled: 1,
    contactWhatsApp: '919483019283',
    timeAgo: '4h ago',
  },
  {
    id: 'need-3',
    title: 'Study Circle & Documentation Prep for 5th Sem Mini Project (BCP586)',
    postedBy: 'Sadiya M Dhalayat',
    college: 'SGBIT Belagavi · AI & Data Science',
    avatar: 'S',
    color: '#9A243F',
    type: 'Academic (BCP586)',
    description: 'Forming a study and review group to polish project reports, system architecture diagrams, and viva presentations before the upcoming evaluation deadline.',
    skills: ['LaTeX / Docs', 'FastAPI', 'ML Models', 'Viva Prep'],
    spotsTotal: 5,
    spotsFilled: 4,
    contactWhatsApp: '918197463920',
    timeAgo: '6h ago',
  },
  {
    id: 'need-4',
    title: 'Full Stack MERN Developer for Inter-College Fest Portal',
    postedBy: 'Rohit Maisle',
    college: 'KLS GIT Belagavi · CS Dept',
    avatar: 'R',
    color: '#5D673B',
    type: 'Web Application',
    description: 'Developing the live ticketing, event scheduling, and team registration system for the upcoming inter-college tech fest in Belagavi.',
    skills: ['Node.js', 'Express', 'MongoDB', 'React'],
    spotsTotal: 4,
    spotsFilled: 2,
    contactWhatsApp: '919740182736',
    timeAgo: '1d ago',
  },
]

// Pre-seeded chat messages per channel
const INITIAL_MESSAGES = {
  'general-belagavi': [
    { id: 'm1', user: 'Zaveriya Mulla', college: 'SGBIT AI & DS', time: '10:14 PM', text: 'Hey everyone! Is anyone heading to the Belagavi Smart City Hackathon this weekend?', avatar: 'Z', color: '#930400' },
    { id: 'm2', user: 'Vinod Bhange', college: 'KLE Tech', time: '10:16 PM', text: 'Yes! Our robotics guild registered two teams. The command centre venue is top-tier.', avatar: 'V', color: '#265B9A' },
    { id: 'm3', user: 'Sadiya M Dhalayat', college: 'SGBIT', time: '10:18 PM', text: 'Make sure to check the traffic updates before leaving — Khade Bazar had diversions active today!', avatar: 'S', color: '#9A243F' },
    { id: 'm4', user: 'Rohit Maisle', college: 'KLS GIT', time: '10:20 PM', text: 'UrbanPulse has real-time traffic corridor monitoring for that. Super handy for college commute!', avatar: 'R', color: '#5D673B' },
  ],
  'ai-data-science': [
    { id: 'm5', user: 'Sadiya M Dhalayat', college: 'SGBIT AI & DS', time: '9:30 PM', text: 'Has anyone benchmarked the TF-IDF vs cosine affinity matching for student skill embeddings?', avatar: 'S', color: '#9A243F' },
    { id: 'm6', user: 'Zaveriya Mulla', college: 'SGBIT AI & DS', time: '9:34 PM', text: 'Yes, we integrated it with FastAPI in UrbanPulse — response time is under 18ms on local data!', avatar: 'Z', color: '#930400' },
  ],
  'ros2-robotics': [
    { id: 'm7', user: 'Vinod Bhange', college: 'KLE Tech', time: '8:45 PM', text: 'Got the LiDAR scanner publishing laser scan topics over ROS2 micro-XRCE agent today!', avatar: 'V', color: '#265B9A' },
  ],
  'web-dev-hackers': [
    { id: 'm8', user: 'Rohit Maisle', college: 'KLS GIT', time: '7:15 PM', text: 'Anyone looking for a Tailwind/React frontend collaborator for the upcoming tech fest?', avatar: 'R', color: '#5D673B' },
  ],
  'bcp586-mini-project': [
    { id: 'm9', user: 'Zaveriya Mulla', college: 'SGBIT AI & DS', time: '10:45 PM', text: 'Phase-I Mini Project deadline is in 2 days. We are putting finishing touches on UrbanPulse!', avatar: 'Z', color: '#930400' },
    { id: 'm10', user: 'Sadiya M Dhalayat', college: 'SGBIT AI & DS', time: '10:48 PM', text: 'All 97 test cases are passing cleanly and the mascot companion UI is looking awesome.', avatar: 'S', color: '#9A243F' },
  ],
}

// Online student peers in Belagavi mesh
const ONLINE_PEERS = [
  { name: 'Zaveriya Mulla', college: 'SGBIT Belagavi', dept: 'AI & Data Science (5th Sem)', status: 'Building UrbanPulse', avatar: 'Z', color: '#930400', isHost: true },
  { name: 'Vinod Bhange', college: 'KLE Tech University', dept: 'Robotics & Automation', status: 'Streaming ROS2 SLAM', avatar: 'V', color: '#265B9A' },
  { name: 'Sadiya M Dhalayat', college: 'SGBIT Belagavi', dept: 'AI & Data Science', status: 'Reviewing ML Models', avatar: 'S', color: '#9A243F' },
  { name: 'Rohit Maisle', college: 'KLS GIT Belagavi', dept: 'Computer Science', status: 'Looking for Hackathon Team', avatar: 'R', color: '#5D673B' },
  { name: 'Aishwarya Patil', college: 'VTU Belagavi', dept: 'Distributed Systems', status: 'In Quiet Study Haven', avatar: 'A', color: '#6366F1' },
  { name: 'Scholar Matcher', college: 'UrbanPulse Mascot', dept: 'AI Affinity Companion', status: 'Matching Scholars', avatar: '🐾', color: '#265B9A', isBot: true },
]

export default function StudentPanel({ data, loading = false, error = null, onOpenChat }) {
  // Navigation & Channels
  const [channels, setChannels] = useState(() => {
    try {
      const saved = localStorage.getItem('urbanpulse_discord_channels')
      return saved ? JSON.parse(saved) : DEFAULT_CHANNELS
    } catch {
      return DEFAULT_CHANNELS
    }
  })
  const [activeChannelId, setActiveChannelId] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const ch = params.get('channel')
      if (ch) return ch
    } catch {}
    return 'find-project-mates'
  })

  // Project Needs / Teammates Board
  const [needs, setNeeds] = useState(() => {
    try {
      const saved = localStorage.getItem('urbanpulse_project_needs')
      return saved ? JSON.parse(saved) : INITIAL_PROJECT_NEEDS
    } catch {
      return INITIAL_PROJECT_NEEDS
    }
  })

  // Messages per channel
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem('urbanpulse_discord_messages')
      return saved ? JSON.parse(saved) : INITIAL_MESSAGES
    } catch {
      return INITIAL_MESSAGES
    }
  })

  const [messageInput, setMessageInput] = useState('')
  const [appliedNeeds, setAppliedNeeds] = useState({})

  // Modals
  const [showCreateRoomModal, setShowCreateRoomModal] = useState(false)
  const [showPostNeedModal, setShowPostNeedModal] = useState(false)

  // Forms
  const [newRoomName, setNewRoomName] = useState('')
  const [newRoomType, setNewRoomType] = useState('text')
  const [newRoomTopic, setNewRoomTopic] = useState('')

  const [newNeedTitle, setNewNeedTitle] = useState('')
  const [newNeedType, setNewNeedType] = useState('Hackathon')
  const [newNeedDesc, setNewNeedDesc] = useState('')
  const [newNeedSkills, setNewNeedSkills] = useState('')
  const [newNeedSpots, setNewNeedSpots] = useState(3)
  const [newNeedWhatsApp, setNewNeedWhatsApp] = useState('918884931201')

  // Live Stream state
  const [isMicMuted, setIsMicMuted] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)

  const messagesEndRef = useRef(null)

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, activeChannelId])

  // Save changes to localStorage
  const saveChannels = (updated) => {
    setChannels(updated)
    try { localStorage.setItem('urbanpulse_discord_channels', JSON.stringify(updated)) } catch {}
  }

  const saveNeeds = (updated) => {
    setNeeds(updated)
    try { localStorage.setItem('urbanpulse_project_needs', JSON.stringify(updated)) } catch {}
  }

  const saveMessages = (updated) => {
    setMessages(updated)
    try { localStorage.setItem('urbanpulse_discord_messages', JSON.stringify(updated)) } catch {}
  }

  const activeChannel = channels.find((c) => c.id === activeChannelId) || channels[0]

  // Handle Send Message
  const handleSendMessage = (e) => {
    e.preventDefault()
    if (!messageInput.trim()) return

    const newMsg = {
      id: `msg-${Date.now()}`,
      user: 'Zaveriya Mulla (You)',
      college: 'SGBIT Belagavi · AI & DS',
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      text: messageInput.trim(),
      avatar: 'Z',
      color: '#930400',
    }

    const channelMsgs = messages[activeChannelId] || []
    const updated = {
      ...messages,
      [activeChannelId]: [...channelMsgs, newMsg],
    }

    saveMessages(updated)
    setMessageInput('')
  }

  // Handle Create Channel / Room
  const handleCreateRoom = (e) => {
    e.preventDefault()
    if (!newRoomName.trim()) return

    const cleanId = newRoomName.toLowerCase().replace(/[^a-z0-9]/g, '-')
    const newChan = {
      id: cleanId,
      name: cleanId,
      type: newRoomType,
      icon: newRoomType === 'voice' ? Volume2 : newRoomType === 'needs' ? Users : Hash,
      topic: newRoomTopic.trim() || 'Student collaboration channel',
      badge: 'New',
    }

    const updated = [...channels, newChan]
    saveChannels(updated)
    setActiveChannelId(cleanId)
    setShowCreateRoomModal(false)
    setNewRoomName('')
    setNewRoomTopic('')
  }

  // Handle Post Project Need
  const handlePostNeed = (e) => {
    e.preventDefault()
    if (!newNeedTitle.trim() || !newNeedDesc.trim()) return

    const skillsArray = newNeedSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const newEntry = {
      id: `need-${Date.now()}`,
      title: newNeedTitle.trim(),
      postedBy: 'Zaveriya Mulla',
      college: 'SGBIT Belagavi · AI & Data Science (5th Sem)',
      avatar: 'Z',
      color: '#930400',
      type: newNeedType,
      description: newNeedDesc.trim(),
      skills: skillsArray.length ? skillsArray : ['Engineering', 'Coding'],
      spotsTotal: Number(newNeedSpots) || 3,
      spotsFilled: 1,
      contactWhatsApp: newNeedWhatsApp.trim() || '918884931201',
      timeAgo: 'Just now',
    }

    const updated = [newEntry, ...needs]
    saveNeeds(updated)
    setShowPostNeedModal(false)
    setNewNeedTitle('')
    setNewNeedDesc('')
    setNewNeedSkills('')
  }

  const handleApplyNeed = (need) => {
    setAppliedNeeds((prev) => ({ ...prev, [need.id]: true }))
    const text = encodeURIComponent(
      `Hi ${need.postedBy}! I saw your teammate request on UrbanPulse Belagavi for "*${need.title}*". I'd love to collaborate!`
    )
    window.open(`https://api.whatsapp.com/send?phone=${need.contactWhatsApp}&text=${text}`, '_blank')
  }

  return (
    <div
      className="student-panel-container"
      style={{
        display: 'flex',
        height: 'calc(100vh - 120px)',
        minHeight: '620px',
        backgroundColor: 'var(--bg-surface, #FFFFFF)',
        borderRadius: 'var(--radius-xl, 16px)',
        border: '1px solid var(--border-hairline)',
        boxShadow: 'var(--shadow-glass)',
        overflow: 'hidden',
      }}
    >
      {/* 1. DISCORD SERVER & ROOMS SIDEBAR (Left 240px) */}
      <div
        className="student-panel-sidebar"
        style={{
          width: '240px',
          minWidth: '240px',
          backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
          borderRight: '1px solid var(--border-hairline)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          {/* Server Brand Header */}
          <div
            style={{
              padding: '16px 14px',
              borderBottom: '1px solid var(--border-hairline)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--agent-student)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '14px',
                }}
              >
                UP
              </div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  Belagavi Mesh
                </div>
                <div style={{ fontSize: '10.5px', color: 'var(--text-dim)' }}>
                  SGBIT · KLE · GIT · VTU
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowCreateRoomModal(true)}
              style={{
                background: 'transparent',
                border: '1px solid var(--border-hairline)',
                borderRadius: '6px',
                padding: '4px',
                color: 'var(--agent-student)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              title="Create Room / Channel"
            >
              <Plus size={14} />
            </button>
          </div>

          {/* Channels List */}
          <div style={{ padding: '12px 8px', overflowY: 'auto', maxHeight: 'calc(100vh - 220px)' }}>
            {/* Section 1: Teammates & Needs */}
            <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '6px 8px 4px' }}>
              🚀 Project Teams & Needs
            </div>
            {channels
              .filter((c) => c.type === 'needs')
              .map((c) => {
                const isActive = activeChannelId === c.id
                return (
                  <div
                    key={c.id}
                    onClick={() => setActiveChannelId(c.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 10px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      backgroundColor: isActive ? 'var(--agent-student-bg)' : 'transparent',
                      color: isActive ? 'var(--agent-student)' : 'var(--text-secondary)',
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '12.5px',
                      marginBottom: '2px',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Users size={14} />
                      <span>#{c.name}</span>
                    </div>
                    {c.badge && (
                      <span
                        style={{
                          fontSize: '9.5px',
                          fontWeight: 800,
                          padding: '1px 6px',
                          borderRadius: '999px',
                          backgroundColor: 'var(--agent-traffic)',
                          color: '#FFFFFF',
                        }}
                      >
                        {c.badge}
                      </span>
                    )}
                  </div>
                )
              })}

            {/* Section 2: Voice & Study Stream */}
            <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '14px 8px 4px' }}>
              🎙️ Voice & Study Streams
            </div>
            {channels
              .filter((c) => c.type === 'voice')
              .map((c) => {
                const isActive = activeChannelId === c.id
                return (
                  <div
                    key={c.id}
                    onClick={() => setActiveChannelId(c.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 10px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      backgroundColor: isActive ? 'var(--agent-student-bg)' : 'transparent',
                      color: isActive ? 'var(--agent-student)' : 'var(--text-secondary)',
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '12.5px',
                      marginBottom: '2px',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Radio size={14} color={c.isLive ? '#22C55E' : 'inherit'} />
                      <span>{c.name}</span>
                    </div>
                    {c.badge && (
                      <span
                        style={{
                          fontSize: '9px',
                          fontWeight: 800,
                          padding: '1px 6px',
                          borderRadius: '999px',
                          backgroundColor: c.isLive ? '#DC2626' : 'var(--agent-student)',
                          color: '#FFFFFF',
                          animation: c.isLive ? 'pulse 1.5s infinite' : 'none',
                        }}
                      >
                        {c.badge}
                      </span>
                    )}
                  </div>
                )
              })}

            {/* Section 3: Text Channels */}
            <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '14px 8px 4px' }}>
              💬 Discussion Channels
            </div>
            {channels
              .filter((c) => c.type === 'text')
              .map((c) => {
                const isActive = activeChannelId === c.id
                return (
                  <div
                    key={c.id}
                    onClick={() => setActiveChannelId(c.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 10px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      backgroundColor: isActive ? 'var(--agent-student-bg)' : 'transparent',
                      color: isActive ? 'var(--agent-student)' : 'var(--text-secondary)',
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '12.5px',
                      marginBottom: '2px',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Hash size={14} />
                      <span>{c.name}</span>
                    </div>
                    {c.badge && (
                      <span
                        style={{
                          fontSize: '9.5px',
                          fontWeight: 800,
                          padding: '1px 6px',
                          borderRadius: '999px',
                          backgroundColor: 'var(--agent-events-bg)',
                          color: 'var(--agent-events)',
                        }}
                      >
                        {c.badge}
                      </span>
                    )}
                  </div>
                )
              })}
          </div>
        </div>

        {/* Bottom Current User Bar */}
        <div
          style={{
            padding: '12px 14px',
            borderTop: '1px solid var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                backgroundColor: 'var(--agent-traffic)',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              Z
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Zaveriya Mulla
              </div>
              <div style={{ fontSize: '10px', color: '#22C55E' }}>
                ● Online · SGBIT AI&DS
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. MAIN ACTIVE ROOM & STAGE VIEW (Center Flex 1) */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-surface)' }}>
        {/* Room Header */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {activeChannel.type === 'needs' ? (
              <Users size={18} color="var(--agent-student)" />
            ) : activeChannel.type === 'voice' ? (
              <Radio size={18} color="#22C55E" />
            ) : (
              <Hash size={18} color="var(--agent-student)" />
            )}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  #{activeChannel.name}
                </span>
                {activeChannel.badge && (
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: 'var(--agent-student-bg)',
                      color: 'var(--agent-student)',
                    }}
                  >
                    {activeChannel.badge}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>
                {activeChannel.topic}
              </div>
            </div>
          </div>

          {/* Action buttons on room header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => setShowPostNeedModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--agent-student)',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(38, 91, 154, 0.25)',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              <Plus size={14} />
              <span>Post a Need / Teammate</span>
            </button>

            {onOpenChat && (
              <button
                onClick={() => onOpenChat('student')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--agent-student-bg)',
                  color: 'var(--agent-student)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Bot size={13} />
                <span>Ask Scholar Matcher</span>
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Center View */}
        {activeChannel.type === 'needs' ? (
          /* ==========================================================
             VIEW 1: PROJECT NEEDS & TEAMMATES BOARD
             ========================================================== */
          <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                padding: '14px 18px',
                borderRadius: 'var(--radius-lg, 12px)',
                backgroundColor: 'var(--agent-student-bg)',
                border: '1px solid var(--agent-student-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--agent-student)' }}>
                  🎯 Collegiate Project & Teammate Matcher
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  Need a collaborator for a hackathon, robotics rover, or 5th sem lab project? Post your request below!
                </div>
              </div>
              <button
                onClick={() => setShowPostNeedModal(true)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--agent-student)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                + Post New Need
              </button>
            </div>

            {/* Needs Cards Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
              {needs.map((need) => {
                const isApplied = Boolean(appliedNeeds[need.id])
                return (
                  <div
                    key={need.id}
                    style={{
                      padding: '16px 18px',
                      borderRadius: 'var(--radius-lg, 12px)',
                      border: '1px solid var(--border-hairline)',
                      backgroundColor: 'var(--bg-surface)',
                      boxShadow: 'var(--shadow-glass)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--agent-student)')}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-hairline)')}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            backgroundColor: `${need.color}18`,
                            color: need.color,
                            fontWeight: 800,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '13px',
                            border: `1.5px solid ${need.color}33`,
                          }}
                        >
                          {need.avatar}
                        </div>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {need.postedBy}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                            {need.college} · {need.timeAgo}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          style={{
                            fontSize: '10.5px',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: 'var(--radius-pill)',
                            backgroundColor: 'var(--agent-student-bg)',
                            color: 'var(--agent-student)',
                          }}
                        >
                          {need.type}
                        </span>
                        <span
                          style={{
                            fontSize: '10.5px',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: 'var(--radius-pill)',
                            backgroundColor: need.spotsFilled >= need.spotsTotal ? 'var(--status-critical-bg)' : 'var(--status-ok-bg)',
                            color: need.spotsFilled >= need.spotsTotal ? 'var(--status-critical)' : 'var(--status-ok)',
                          }}
                        >
                          {need.spotsFilled} / {need.spotsTotal} Spots
                        </span>
                      </div>
                    </div>

                    <h4
                      style={{
                        fontFamily: 'var(--font-display, Playfair Display)',
                        fontSize: '16.5px',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        margin: 0,
                        lineHeight: 1.3,
                      }}
                    >
                      {need.title}
                    </h4>

                    <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                      {need.description}
                    </p>

                    {/* Skill Tags */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      {need.skills.map((skill) => (
                        <span
                          key={skill}
                          style={{
                            fontSize: '10.5px',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 'var(--radius-pill)',
                            border: '1px solid var(--border-hairline)',
                            backgroundColor: 'var(--bg-surface-raised)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          #{skill}
                        </span>
                      ))}
                    </div>

                    {/* Footer Actions */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: '8px',
                        borderTop: '1px solid var(--border-hairline)',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      <button
                        onClick={() => handleApplyNeed(need)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 14px',
                          borderRadius: 'var(--radius-pill)',
                          border: 'none',
                          backgroundColor: isApplied ? '#22C55E' : 'var(--agent-student)',
                          color: '#FFFFFF',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <MessageSquare size={13} />
                        <span>{isApplied ? 'Connected on WhatsApp ✓' : 'Connect / Apply on WhatsApp'}</span>
                      </button>

                      <button
                        onClick={() => setActiveChannelId('general-belagavi')}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--agent-student)',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Discuss in #general &rarr;
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : activeChannel.type === 'voice' ? (
          /* ==========================================================
             VIEW 2: LIVE STUDY STREAM STAGE
             ========================================================== */
          <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Stream Canvas Mockup */}
            <div
              style={{
                width: '100%',
                height: '320px',
                borderRadius: 'var(--radius-lg, 12px)',
                backgroundColor: '#0F172A',
                border: '1px solid #1E293B',
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '16px',
                color: '#FFFFFF',
                boxShadow: '0 12px 32px rgba(0,0,0,0.25)',
              }}
            >
              {/* Top Stream Bar */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      backgroundColor: '#DC2626',
                      color: '#FFFFFF',
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-pill)',
                      letterSpacing: '0.04em',
                    }}
                  >
                    ● LIVE STREAM
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 700 }}>
                    Coding UrbanPulse with Zaveriya, Vinod & Sadiya
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#94A3B8' }}>
                  4 Students in Room
                </div>
              </div>

              {/* Center Screen Share Animation & Preview */}
              <div
                style={{
                  alignSelf: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <div
                  style={{
                    width: '84px',
                    height: '84px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(38, 91, 154, 0.25)',
                    border: '3px solid #265B9A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 24px rgba(38, 91, 154, 0.5)',
                  }}
                >
                  <Monitor size={36} color="#95BAEB" />
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '14px', fontWeight: 700 }}>
                    Zaveriya Mulla is Sharing Screen (Vite + React)
                  </div>
                  <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                    SGBIT Belagavi AI & DS · Mini Project Phase-I
                  </div>
                </div>
              </div>

              {/* Bottom Speaker Avatars Row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {ONLINE_PEERS.slice(0, 4).map((peer) => (
                    <div
                      key={peer.name}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '4px 8px',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(255,255,255,0.12)',
                        fontSize: '11px',
                      }}
                    >
                      <span style={{ color: peer.color, fontWeight: 800 }}>{peer.avatar}</span>
                      <span>{peer.name.split(' ')[0]}</span>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#22C55E' }} />
                    </div>
                  ))}
                </div>

                {/* Stream Controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    onClick={() => setIsMicMuted(!isMicMuted)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: isMicMuted ? '#EF4444' : 'rgba(255,255,255,0.15)',
                      border: 'none',
                      color: '#FFFFFF',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    {isMicMuted ? <MicOff size={13} /> : <Mic size={13} />}
                    <span>{isMicMuted ? 'Muted' : 'Mute'}</span>
                  </button>

                  <button
                    onClick={() => setIsScreenSharing(!isScreenSharing)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: isScreenSharing ? '#22C55E' : 'rgba(255,255,255,0.15)',
                      border: 'none',
                      color: '#FFFFFF',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <Monitor size={13} />
                    <span>{isScreenSharing ? 'Sharing' : 'Share Screen'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Stream Chat Sub-panel */}
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
              💬 Live Stream Discussion
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {(messages['general-belagavi'] || []).slice(-3).map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-surface-raised)',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <strong style={{ color: msg.color }}>{msg.user}:</strong>
                  <span>{msg.text}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* ==========================================================
             VIEW 3: TEXT CHAT MESSAGES STREAM
             ========================================================== */
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {/* Scrollable Messages Area */}
            <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {(messages[activeChannelId] || []).length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-dim)', fontSize: '13px' }}>
                  This is the start of the <strong>#{activeChannel.name}</strong> channel. Send a message to start the conversation!
                </div>
              ) : (
                (messages[activeChannelId] || []).map((msg) => (
                  <div key={msg.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        backgroundColor: `${msg.color}18`,
                        color: msg.color,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '14px',
                        border: `1.5px solid ${msg.color}33`,
                        flexShrink: 0,
                      }}
                    >
                      {msg.avatar || 'U'}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                          {msg.user}
                        </span>
                        <span style={{ fontSize: '10.5px', color: 'var(--text-dim)' }}>
                          {msg.college} · {msg.time}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '13px',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.5,
                          marginTop: '2px',
                        }}
                      >
                        {msg.text}
                      </div>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat Input Bar */}
            <form
              onSubmit={handleSendMessage}
              style={{
                padding: '14px 20px',
                borderTop: '1px solid var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <input
                type="text"
                placeholder={`Message #${activeChannel.name}... (Press Enter to Send)`}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                style={{
                  flex: 1,
                  padding: '11px 16px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                style={{
                  padding: '10px 18px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--agent-student)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 12px rgba(38, 91, 154, 0.25)',
                }}
              >
                <span>Send</span>
                <Send size={13} />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* 3. ONLINE SCHOLARS & PEERS LIST (Right 220px) */}
      <div
        className="student-panel-online-sidebar desktop-only"
        style={{
          width: '220px',
          minWidth: '220px',
          backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
          borderLeft: '1px solid var(--border-hairline)',
          display: 'flex',
          flexDirection: 'column',
          padding: '16px 12px',
          overflowY: 'auto',
        }}
      >
        <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '12px' }}>
          Scholars Online ({ONLINE_PEERS.length})
        </div>

        {/* Scholar Matcher AI Mascot Card */}
        <div
          onClick={() => onOpenChat && onOpenChat('student')}
          style={{
            padding: '10px',
            borderRadius: '10px',
            backgroundColor: 'var(--agent-student-bg)',
            border: '1px solid var(--agent-student-border)',
            marginBottom: '14px',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          title="Click to get AI peer matching recommendations"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>🐾</span>
            <div>
              <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--agent-student)' }}>
                Scholar Matcher
              </div>
              <div style={{ fontSize: '9.5px', color: 'var(--text-dim)' }}>
                AI Teammate Advisor
              </div>
            </div>
          </div>
        </div>

        {/* Peer items */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {ONLINE_PEERS.map((peer) => (
            <div
              key={peer.name}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                padding: '6px',
                borderRadius: '8px',
                transition: 'background 0.15s ease',
              }}
            >
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: `${peer.color}20`,
                  color: peer.color,
                  fontWeight: 800,
                  fontSize: '11px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  position: 'relative',
                }}
              >
                {peer.avatar}
                <span
                  style={{
                    position: 'absolute',
                    bottom: '-1px',
                    right: '-1px',
                    width: '7px',
                    height: '7px',
                    borderRadius: '50%',
                    backgroundColor: '#22C55E',
                    border: '1.5px solid #FFFFFF',
                  }}
                />
              </div>

              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                  {peer.name}
                </div>
                <div style={{ fontSize: '10px', color: 'var(--text-dim)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                  {peer.college}
                </div>
                <div style={{ fontSize: '9.5px', color: peer.color, fontWeight: 600 }}>
                  {peer.status}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ==========================================================
          MODAL 1: CREATE ROOM / CHANNEL MODAL
          ========================================================== */}
      {showCreateRoomModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(6px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreateRoomModal(false)
          }}
        >
          <div
            style={{
              width: '440px',
              maxWidth: '95vw',
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              borderRadius: 'var(--radius-xl, 16px)',
              padding: '24px',
              border: '1px solid var(--border-hairline)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.28)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                Create a Student Room
              </h3>
              <button
                onClick={() => setShowCreateRoomModal(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateRoom} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Room Type
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginTop: '6px' }}>
                  {[
                    { id: 'text', label: '💬 Text Chat' },
                    { id: 'needs', label: '🚀 Project Needs' },
                    { id: 'voice', label: '🎙️ Live Stream' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setNewRoomType(t.id)}
                      style={{
                        padding: '8px',
                        borderRadius: '8px',
                        fontSize: '11px',
                        fontWeight: 700,
                        border: newRoomType === t.id ? '2px solid var(--agent-student)' : '1px solid var(--border-hairline)',
                        backgroundColor: newRoomType === t.id ? 'var(--agent-student-bg)' : 'transparent',
                        color: newRoomType === t.id ? 'var(--agent-student)' : 'var(--text-secondary)',
                        cursor: 'pointer',
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Channel Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. iot-edge-sensors or git-hackathon"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    marginTop: '6px',
                    fontSize: '13px',
                    outline: 'none',
                  }}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Topic / Description
                </label>
                <input
                  type="text"
                  placeholder="What is this channel for?"
                  value={newRoomTopic}
                  onChange={(e) => setNewRoomTopic(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    marginTop: '6px',
                    fontSize: '13px',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateRoomModal(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 'var(--radius-pill)',
                    border: '1px solid var(--border-hairline)',
                    background: 'transparent',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 18px',
                    borderRadius: 'var(--radius-pill)',
                    border: 'none',
                    backgroundColor: 'var(--agent-student)',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Create Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================================
          MODAL 2: POST A NEED / TEAMMATE REQUEST
          ========================================================== */}
      {showPostNeedModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(6px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPostNeedModal(false)
          }}
        >
          <div
            style={{
              width: '520px',
              maxWidth: '95vw',
              maxHeight: '90vh',
              overflowY: 'auto',
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              borderRadius: 'var(--radius-xl, 16px)',
              padding: '24px',
              border: '1px solid var(--border-hairline)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.28)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                  Post a Project Need or Teammate Request
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '2px' }}>
                  Posted across Belagavi student network · SGBIT, KLE Tech, KLS GIT & VTU
                </div>
              </div>
              <button
                onClick={() => setShowPostNeedModal(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePostNeed} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Need Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Need 1 Full-Stack Dev for Smart City Hackathon 2026"
                  value={newNeedTitle}
                  onChange={(e) => setNewNeedTitle(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    marginTop: '6px',
                    fontSize: '13px',
                    outline: 'none',
                  }}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                    Category
                  </label>
                  <select
                    value={newNeedType}
                    onChange={(e) => setNewNeedType(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-hairline)',
                      marginTop: '6px',
                      fontSize: '13px',
                      outline: 'none',
                      backgroundColor: 'transparent',
                    }}
                  >
                    <option value="Hackathon">🏆 Hackathon Team</option>
                    <option value="Mini Project (BCP586)">🎓 Mini Project (BCP586)</option>
                    <option value="Robotics / IoT">🤖 Robotics / Hardware</option>
                    <option value="Web / App Dev">💻 Web / Mobile App</option>
                    <option value="Study Circle">📚 Study & Exam Prep</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                    Total Team Spots
                  </label>
                  <input
                    type="number"
                    min="2"
                    max="8"
                    value={newNeedSpots}
                    onChange={(e) => setNewNeedSpots(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-hairline)',
                      marginTop: '6px',
                      fontSize: '13px',
                      outline: 'none',
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Project Description & Requirements
                </label>
                <textarea
                  rows="3"
                  placeholder="Describe your project, what problem you are solving, and what role this teammate will play..."
                  value={newNeedDesc}
                  onChange={(e) => setNewNeedDesc(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    marginTop: '6px',
                    fontSize: '13px',
                    outline: 'none',
                    fontFamily: 'inherit',
                  }}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Key Skills Needed (Comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. React, Python, ROS2, FastAPI, Figma"
                  value={newNeedSkills}
                  onChange={(e) => setNewNeedSkills(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    marginTop: '6px',
                    fontSize: '13px',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Contact WhatsApp Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. 918884931201"
                  value={newNeedWhatsApp}
                  onChange={(e) => setNewNeedWhatsApp(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    marginTop: '6px',
                    fontSize: '13px',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowPostNeedModal(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 'var(--radius-pill)',
                    border: '1px solid var(--border-hairline)',
                    background: 'transparent',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 20px',
                    borderRadius: 'var(--radius-pill)',
                    border: 'none',
                    backgroundColor: 'var(--agent-student)',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(38, 91, 154, 0.25)',
                  }}
                >
                  Publish Need
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
