import React, { useState, useEffect, useRef } from 'react'
import {
  Hash,
  Users,
  Plus,
  Send,
  MessageSquare,
  Radio,
  Volume2,
  Mic,
  MicOff,
  Monitor,
  CheckCircle2,
  X,
  Sparkles,
  Bot,
  Clock,
  Share2,
} from 'lucide-react'

import { dataService } from '../services/dataService.js'
import DirectMessagesView from './community/DirectMessagesView.jsx'
import PeopleDirectory from './community/PeopleDirectory.jsx'
import CommunityFeed from './community/CommunityFeed.jsx'
import UserAvatar from './community/UserAvatar.jsx'

// Default Discord channels for Belagavi students
const CHANNELS = [
  { id: 'general-belagavi', name: 'general-belagavi', topic: 'General campus chit-chat, fests, and student life in Belagavi' },
  { id: 'ai-data-science', name: 'ai-data-science', topic: 'Machine learning, PyTorch, and SGBIT AI & DS projects' },
  { id: 'ros2-robotics', name: 'ros2-robotics', topic: 'Autonomous rovers, hardware tinkering, ROS2, and Jetson' },
  { id: 'web-dev-hackers', name: 'web-dev-hackers', topic: 'React, Node, Vite, Tailwind, and full-stack prototypes' },
  { id: 'bcp586-mini-project', name: 'bcp586-mini-project', topic: '5th Sem Mini Project Phase-I (BCP586) study circles', badge: 'Phase-I' },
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
  { name: 'Zaveriya Mulla', college: 'SGBIT Belagavi', dept: 'AI & Data Science (5th Sem)', avatar: 'Z', color: '#930400' },
  { name: 'Vinod Bhange', college: 'KLE Tech University', dept: 'Robotics & Automation', avatar: 'V', color: '#265B9A' },
  { name: 'Sadiya M Dhalayat', college: 'SGBIT Belagavi', dept: 'AI & Data Science', avatar: 'S', color: '#9A243F' },
  { name: 'Rohit Maisle', college: 'KLS GIT Belagavi', dept: 'Computer Science', avatar: 'R', color: '#5D673B' },
  { name: 'Aishwarya Patil', college: 'VTU Belagavi', dept: 'Distributed Systems', avatar: 'A', color: '#6366F1' },
]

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
}) {
  // Main view switcher: 'feed' | 'chat' | 'people' | 'dms' | 'lounge'
  const [internalView, setInternalView] = useState('feed')
  const activeView = activeSubView && ['feed', 'needs', 'chat', 'lounge', 'people', 'dms'].includes(activeSubView)
    ? (activeSubView === 'needs' ? 'feed' : activeSubView)
    : internalView
  const setActiveView = (v) => {
    setInternalView(v)
    if (onChangeSubView) onChangeSubView(v)
  }
  const [activeChannelId, setActiveChannelId] = useState('general-belagavi')

  // Project Needs State
  const [needs, setNeeds] = useState(() => {
    try {
      const saved = localStorage.getItem('urbanpulse_project_needs')
      return saved ? JSON.parse(saved) : INITIAL_PROJECT_NEEDS
    } catch {
      return INITIAL_PROJECT_NEEDS
    }
  })
  const [appliedNeeds, setAppliedNeeds] = useState({})
  const [showPostNeedModal, setShowPostNeedModal] = useState(false)

  // Form states for new need
  const [newTitle, setNewTitle] = useState('')
  const [newCategory, setNewCategory] = useState('Hackathon')
  const [newDesc, setNewDesc] = useState('')
  const [newSkills, setNewSkills] = useState('')
  const [newSpots, setNewSpots] = useState(3)
  const [newWhatsApp, setNewWhatsApp] = useState('918884931201')

  // Chat State
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem('urbanpulse_discord_messages')
      return saved ? JSON.parse(saved) : INITIAL_MESSAGES
    } catch {
      return INITIAL_MESSAGES
    }
  })
  const [messageInput, setMessageInput] = useState('')
  const messagesEndRef = useRef(null)

  // Lounge state
  const [isMuted, setIsMuted] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)

  useEffect(() => {
    if (activeView === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, activeChannelId, activeView])

  const handleApplyNeed = (need) => {
    setAppliedNeeds((prev) => ({ ...prev, [need.id]: true }))
    if (onStartDm) {
      onStartDm('aarav_k')
    } else {
      setActiveView('dms')
    }
  }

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

    setMessages(updated)
    try {
      localStorage.setItem('urbanpulse_discord_messages', JSON.stringify(updated))
    } catch {}
    setMessageInput('')
  }

  const handlePostNeed = (e) => {
    e.preventDefault()
    if (!newTitle.trim() || !newDesc.trim()) return

    const skillsArr = newSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const newEntry = {
      id: `need-${Date.now()}`,
      title: newTitle.trim(),
      postedBy: 'Zaveriya Mulla',
      college: 'SGBIT Belagavi · AI & Data Science (5th Sem)',
      avatar: 'Z',
      color: '#930400',
      type: newCategory,
      description: newDesc.trim(),
      skills: skillsArr.length ? skillsArr : ['React', 'Python', 'AI'],
      spotsTotal: Number(newSpots) || 3,
      spotsFilled: 1,
      contactWhatsApp: newWhatsApp.trim() || '918884931201',
      timeAgo: 'Just now',
    }

    const updated = [newEntry, ...needs]
    setNeeds(updated)
    try {
      localStorage.setItem('urbanpulse_project_needs', JSON.stringify(updated))
    } catch {}

    setShowPostNeedModal(false)
    setNewTitle('')
    setNewDesc('')
    setNewSkills('')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. Clean Top Header Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '16px 20px',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg, 12px)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        {/* Left: View Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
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
            <span>Community Feed ({dataService.listPosts().length})</span>
          </button>

          <button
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
            <span>Student Chat</span>
          </button>

          <button
            onClick={() => setActiveView('lounge')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: 'var(--radius-pill)',
              border: activeView === 'lounge' ? '1px solid #22C55E' : '1px solid var(--border-hairline)',
              backgroundColor: activeView === 'lounge' ? 'rgba(34, 197, 94, 0.1)' : 'transparent',
              color: activeView === 'lounge' ? '#16A34A' : 'var(--text-secondary)',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Radio size={14} color="#16A34A" />
            <span>Live Study Lounge</span>
          </button>

          <button
            onClick={() => setActiveView('people')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: 'var(--radius-pill)',
              border: activeView === 'people' ? '1px solid var(--agent-student)' : '1px solid var(--border-hairline)',
              backgroundColor: activeView === 'people' ? 'var(--agent-student-bg)' : 'transparent',
              color: activeView === 'people' ? 'var(--agent-student)' : 'var(--text-secondary)',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Users size={14} />
            <span>People</span>
          </button>

          <button
            onClick={() => setActiveView('dms')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: 'var(--radius-pill)',
              border: activeView === 'dms' ? '1px solid var(--agent-student)' : '1px solid var(--border-hairline)',
              backgroundColor: activeView === 'dms' ? 'var(--agent-student-bg)' : 'transparent',
              color: activeView === 'dms' ? 'var(--agent-student)' : 'var(--text-secondary)',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <MessageSquare size={14} />
            <span>Messages ({dataService.getDmUnreadCount()})</span>
          </button>
        </div>

        {/* Right: Peers Avatars & Post Action */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Active Peers Counter */}
          <div
            title="Active students online across SGBIT, KLE Tech, KLS GIT & VTU"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--bg-surface-raised)',
              border: '1px solid var(--border-hairline)',
              fontSize: '11px',
              color: 'var(--text-secondary)',
              fontWeight: 600,
            }}
          >
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#22C55E' }} />
            <span>5 Peers Online</span>
            <div style={{ display: 'flex', marginLeft: '4px' }}>
              {ONLINE_PEERS.map((p, idx) => (
                <div
                  key={p.name}
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    backgroundColor: p.color,
                    color: '#FFFFFF',
                    fontSize: '9px',
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginLeft: idx > 0 ? '-5px' : 0,
                    border: '1.5px solid var(--bg-surface)',
                  }}
                >
                  {p.avatar}
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => setShowPostNeedModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--agent-student)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(38, 91, 154, 0.25)',
              transition: 'all 0.15s ease',
            }}
          >
            <Plus size={14} />
            <span>Post a Need</span>
          </button>

          {onOpenChat && (
            <button
              onClick={() => onOpenChat('student')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 12px',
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

      {/* 2. Content Area */}
      {activeView === 'feed' && (
        <CommunityFeed
          onOpenProfile={onOpenProfile}
          onStartDm={(username) => {
            if (onStartDm) onStartDm(username)
            else setActiveView('dms')
          }}
          renderPostCityCheck={renderPostCityCheck}
          renderComposerCityCheck={renderComposerCityCheck}
        />
      )}

      {activeView === 'needs' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(460px, 1fr))', gap: '16px' }}>
          {needs.map((need) => {
            const isApplied = Boolean(appliedNeeds[need.id])
            return (
              <div
                key={need.id}
                style={{
                  padding: '20px',
                  borderRadius: 'var(--radius-lg, 12px)',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  boxShadow: 'var(--shadow-glass)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
              >
                <div>
                  {/* Card Header: Avatar & Info */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '50%',
                          backgroundColor: `${need.color}15`,
                          color: need.color,
                          fontWeight: 800,
                          fontSize: '13px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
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
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: 'var(--agent-student-bg)',
                          color: 'var(--agent-student)',
                        }}
                      >
                        {need.type}
                      </span>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: 'var(--bg-surface-raised)',
                          border: '1px solid var(--border-hairline)',
                          color: 'var(--text-dim)',
                        }}
                      >
                        {need.spotsFilled}/{need.spotsTotal} Spots
                      </span>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h4 style={{ fontSize: '14.5px', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--text-primary)', lineHeight: 1.4 }}>
                    {need.title}
                  </h4>
                  <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                    {need.description}
                  </p>
                </div>

                {/* Skills & Action */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '10px', borderTop: '1px solid var(--border-hairline)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {need.skills.map((skill) => (
                      <span
                        key={skill}
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: 'var(--bg-surface-raised)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        #{skill}
                      </span>
                    ))}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <button
                      onClick={() => handleApplyNeed(need)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '7px 16px',
                        borderRadius: 'var(--radius-pill)',
                        border: 'none',
                        backgroundColor: isApplied ? '#22C55E' : 'var(--agent-student)',
                        color: '#FFFFFF',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <MessageSquare size={13} />
                      <span>{isApplied ? 'Opened DM ✓' : 'Message'}</span>
                    </button>

                    <button
                      onClick={() => {
                        setActiveView('chat')
                        setActiveChannelId('general-belagavi')
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--agent-student)',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Discuss in #general &rarr;
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* View 2: Student Discussion Chat */}
      {activeView === 'chat' && (
        <div
          style={{
            display: 'flex',
            borderRadius: 'var(--radius-lg, 12px)',
            border: '1px solid var(--border-hairline)',
            backgroundColor: 'var(--bg-surface)',
            overflow: 'hidden',
            minHeight: '520px',
          }}
        >
          {/* Channel Selector Sidebar (Left 200px) */}
          <div
            style={{
              width: '210px',
              borderRight: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-surface-raised)',
              padding: '14px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 8px 8px' }}>
              Discussion Channels
            </div>
            {CHANNELS.map((ch) => {
              const isActive = activeChannelId === ch.id
              return (
                <div
                  key={ch.id}
                  onClick={() => setActiveChannelId(ch.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-md, 8px)',
                    cursor: 'pointer',
                    backgroundColor: isActive ? 'var(--agent-student-bg)' : 'transparent',
                    color: isActive ? 'var(--agent-student)' : 'var(--text-secondary)',
                    fontWeight: isActive ? 700 : 500,
                    fontSize: '12px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                    <Hash size={13} />
                    <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                      {ch.name}
                    </span>
                  </div>
                  {ch.badge && (
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: '999px',
                        backgroundColor: 'var(--agent-events-bg)',
                        color: 'var(--agent-events)',
                      }}
                    >
                      {ch.badge}
                    </span>
                  )}
                </div>
              )
            })}
          </div>

          {/* Chat Stream (Right Flex 1) */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {/* Channel Info Header */}
            <div
              style={{
                padding: '12px 18px',
                borderBottom: '1px solid var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Hash size={16} color="var(--agent-student)" />
              <div>
                <span style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  #{activeChannelId}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-dim)', marginLeft: '8px' }}>
                  {CHANNELS.find((c) => c.id === activeChannelId)?.topic}
                </span>
              </div>
            </div>

            {/* Messages Stream */}
            <div
              style={{
                flex: 1,
                padding: '18px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                maxHeight: '440px',
              }}
            >
              {(messages[activeChannelId] || []).map((msg) => (
                <div key={msg.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <div
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '50%',
                      backgroundColor: `${msg.color}20`,
                      color: msg.color,
                      fontWeight: 800,
                      fontSize: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {msg.avatar}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {msg.user}
                      </span>
                      <span style={{ fontSize: '10.5px', color: 'var(--text-dim)' }}>
                        {msg.college} · {msg.time}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.5,
                        marginTop: '2px',
                        backgroundColor: 'var(--bg-surface-raised)',
                        padding: '8px 12px',
                        borderRadius: '0 10px 10px 10px',
                        display: 'inline-block',
                        maxWidth: '90%',
                      }}
                    >
                      {msg.text}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat Input Bar */}
            <form
              onSubmit={handleSendMessage}
              style={{
                padding: '12px 18px',
                borderTop: '1px solid var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: 'var(--bg-surface-raised)',
              }}
            >
              <input
                type="text"
                placeholder={`Message #${activeChannelId}...`}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                style={{
                  flex: 1,
                  padding: '9px 14px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--agent-student)',
                  color: '#FFFFFF',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* View 3: Live Study Lounge */}
      {activeView === 'lounge' && (
        <div
          style={{
            padding: '24px',
            borderRadius: 'var(--radius-lg, 12px)',
            backgroundColor: '#0F172A',
            color: '#FFFFFF',
            border: '1px solid #1E293B',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: '10px',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-pill)',
                }}
              >
                ● LIVE
              </span>
              <span style={{ fontSize: '15px', fontWeight: 800 }}>
                Coding UrbanPulse with Zaveriya, Vinod & Sadiya
              </span>
            </div>
            <div style={{ fontSize: '12px', color: '#94A3B8' }}>
              4 Students in Lounge · SGBIT & KLE Tech
            </div>
          </div>

          {/* Active Participants Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            {[
              { name: 'Zaveriya Mulla (Host)', college: 'SGBIT AI & DS', color: '#930400', mic: !isMuted },
              { name: 'Vinod Bhange', college: 'KLE Tech University', color: '#265B9A', mic: true },
              { name: 'Sadiya M Dhalayat', college: 'SGBIT AI & DS', color: '#9A243F', mic: false },
              { name: 'Rohit Maisle', college: 'KLS GIT Belagavi', color: '#5D673B', mic: true },
            ].map((p) => (
              <div
                key={p.name}
                style={{
                  padding: '16px',
                  borderRadius: '10px',
                  backgroundColor: '#1E293B',
                  border: '1px solid #334155',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    backgroundColor: p.color,
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {p.name[0]}
                </div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700 }}>{p.name}</div>
                  <div style={{ fontSize: '11px', color: '#94A3B8' }}>{p.college}</div>
                </div>
                <div style={{ fontSize: '10.5px', color: p.mic ? '#22C55E' : '#EF4444', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {p.mic ? <Mic size={12} /> : <MicOff size={12} />}
                  <span>{p.mic ? 'Speaking' : 'Muted'}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Controls Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              paddingTop: '12px',
              borderTop: '1px solid #1E293B',
            }}
          >
            <button
              onClick={() => setIsMuted((prev) => !prev)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: 'var(--radius-pill)',
                border: 'none',
                backgroundColor: isMuted ? '#EF4444' : '#334155',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {isMuted ? <MicOff size={14} /> : <Mic size={14} />}
              <span>{isMuted ? 'Unmute Mic' : 'Mute Mic'}</span>
            </button>

            <button
              onClick={() => setIsScreenSharing((prev) => !prev)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: 'var(--radius-pill)',
                border: 'none',
                backgroundColor: isScreenSharing ? '#3B82F6' : '#334155',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Monitor size={14} />
              <span>{isScreenSharing ? 'Stop Screen Share' : 'Share Screen'}</span>
            </button>
          </div>
        </div>
      )}

      {/* View 4: People Directory & Suggested Peers */}
      {activeView === 'people' && (
        <PeopleDirectory
          onOpenProfile={onOpenProfile}
          onStartDm={(username) => {
            if (onStartDm) onStartDm(username)
            else setActiveView('dms')
          }}
        />
      )}

      {/* View 5: WhatsApp-style Direct Messages */}
      {activeView === 'dms' && (
        <DirectMessagesView
          initialRecipient={dmTargetUser}
          onOpenProfile={onOpenProfile}
        />
      )}

      {/* Modal: Post New Project Need */}
      {showPostNeedModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(6px)',
            zIndex: 10000,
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
              width: '460px',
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
                Post a Project Need
              </h3>
              <button
                onClick={() => setShowPostNeedModal(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePostNeed} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Project Title / Teammate Role
                </label>
                <input
                  type="text"
                  placeholder="e.g. Need 1 ML Engineer for Hackathon"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontSize: '12.5px',
                    marginTop: '4px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontSize: '12.5px',
                    marginTop: '4px',
                    boxSizing: 'border-box',
                  }}
                >
                  <option value="Hackathon">Hackathon</option>
                  <option value="Hardware / Robotics">Hardware / Robotics</option>
                  <option value="Academic (BCP586)">Academic (BCP586 Mini Project)</option>
                  <option value="Web Application">Web Application</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Description
                </label>
                <textarea
                  placeholder="Describe your project, what problem you are solving, and what you need help with..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  required
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontSize: '12.5px',
                    marginTop: '4px',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Required Skills (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. React, Python, FastAPI, ROS2"
                  value={newSkills}
                  onChange={(e) => setNewSkills(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontSize: '12.5px',
                    marginTop: '4px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                    Total Spots
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newSpots}
                    onChange={(e) => setNewSpots(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-hairline)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      fontSize: '12.5px',
                      marginTop: '4px',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={newWhatsApp}
                    onChange={(e) => setNewWhatsApp(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-hairline)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      fontSize: '12.5px',
                      marginTop: '4px',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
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
                    color: 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: 600,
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
                  Post to Belagavi Mesh
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
