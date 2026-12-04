/**
 * frontend/src/services/localStore.js
 * Zero-setup localStorage-backed implementation of the shared UrbanPulse community data service.
 */
import {
  SEED_PROFILES,
  SEED_FOLLOWS,
  SEED_EVENTS,
  SEED_POSTS,
  SEED_COMMENTS,
  SEED_LIKES,
  SEED_ROOMS,
  SEED_ROOM_MESSAGES,
  SEED_DM_THREADS,
  SEED_DM_MESSAGES,
  SEED_NOTIFICATIONS,
} from './seedData.js'
import {
  sanitizeText,
  sanitizeUsername,
  sanitizeUrl,
  containsPhoneOrPrivateAddress,
} from '../utils/sanitize.js'
import { API_BASE, hasBackendApi } from '../utils/apiConfig.js'

const STORAGE_KEYS = {
  initialized: 'up_community_seeded_v1',
  currentUser: 'up_current_username',
  tabUser: 'up_tab_username',
  profiles: 'up_profiles',
  follows: 'up_follows',
  blocks: 'up_blocks',
  posts: 'up_posts',
  comments: 'up_comments',
  likes: 'up_likes',
  savedPosts: 'up_saved_posts',
  events: 'up_events',
  eventSubmissions: 'up_event_submissions',
  reports: 'up_reports',
  rooms: 'up_rooms',
  roomMessages: 'up_room_messages',
  roomReadAt: 'up_room_read_at',
  dmThreads: 'up_dm_threads',
  dmMessages: 'up_dm_messages',
  notifications: 'up_notifications',
  postRateLimits: 'up_post_rate_limits',
}

const SHARED_SYNC_KEY_MAP = [
  ['profiles', STORAGE_KEYS.profiles, SEED_PROFILES],
  ['follows', STORAGE_KEYS.follows, SEED_FOLLOWS],
  ['posts', STORAGE_KEYS.posts, SEED_POSTS],
  ['comments', STORAGE_KEYS.comments, SEED_COMMENTS],
  ['likes', STORAGE_KEYS.likes, SEED_LIKES],
  ['events', STORAGE_KEYS.events, SEED_EVENTS],
  ['eventSubmissions', STORAGE_KEYS.eventSubmissions, []],
  ['reports', STORAGE_KEYS.reports, []],
  ['rooms', STORAGE_KEYS.rooms, SEED_ROOMS],
  ['roomMessages', STORAGE_KEYS.roomMessages, SEED_ROOM_MESSAGES],
  ['dmThreads', STORAGE_KEYS.dmThreads, SEED_DM_THREADS],
  ['dmMessages', STORAGE_KEYS.dmMessages, SEED_DM_MESSAGES],
  ['notifications', STORAGE_KEYS.notifications, SEED_NOTIFICATIONS],
  ['postRateLimits', STORAGE_KEYS.postRateLimits, {}],
]

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    console.warn('localStorage write failed:', key, err)
  }
}

const listeners = new Set()
const typingListeners = new Set()
let remoteSyncBooted = false
let serverVersion = 0
let onlineUsersList = []
let syncInFlight = false
let broadcastChannel = null
let wsSocket = null
let wsConnected = false
let wsReconnectTimer = null
let hasLiveBackend = false

function getTabScopedUsername() {
  if (typeof window === 'undefined') return ''
  try {
    const params = new URLSearchParams(window.location.search)
    const paramUser = sanitizeUsername(params.get('user') || '')
    if (paramUser) {
      sessionStorage.setItem(STORAGE_KEYS.tabUser, paramUser)
      return paramUser
    }
    const tabUser = sessionStorage.getItem(STORAGE_KEYS.tabUser)
    if (tabUser) return tabUser
    return localStorage.getItem(STORAGE_KEYS.currentUser) || ''
  } catch {
    return ''
  }
}

function setTabScopedUsername(username) {
  if (typeof window === 'undefined') return
  try {
    if (username) {
      sessionStorage.setItem(STORAGE_KEYS.tabUser, username)
      localStorage.setItem(STORAGE_KEYS.currentUser, username)
    } else {
      sessionStorage.removeItem(STORAGE_KEYS.tabUser)
    }
  } catch {}
}

function getScopedUserKey(baseKey) {
  const me = getTabScopedUsername() || 'guest'
  return `${baseKey}__${me}`
}

function notifyChange(broadcast = true) {
  listeners.forEach((fn) => {
    try {
      fn()
    } catch {}
  })
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('up_data_changed'))
    } catch {}
    if (broadcast && broadcastChannel) {
      try {
        broadcastChannel.postMessage({ type: 'sync', at: Date.now() })
      } catch {}
    }
  }
}

function buildSeedSnapshot() {
  const state = {}
  SHARED_SYNC_KEY_MAP.forEach(([field, storageKey, fallback]) => {
    state[field] = readJson(storageKey, fallback)
  })
  return state
}

let lastProfileResyncAt = 0
let pendingProfileRename = null // { from, to }
const deletedLocally = new Set()
const pendingFollowOverrides = new Map() // key: `${follower}::${following}` -> boolean
const keyedMutationQueues = new Map()
const LEGACY_DEMO_USERNAMES = new Set([
  'aarav_k',
  'diya_deshpande',
  'rohan_patil',
  'meera_joshi',
  'karthik_naik',
  'ananya_kamat',
  'siddharth_c',
  'kavya_angadi',
])

function applyServerState(serverState, nextVersion, onlineUsers) {
  if (!serverState || typeof serverState !== 'object') return false
  let changed = false
  if (typeof nextVersion === 'number' && nextVersion !== serverVersion) {
    serverVersion = nextVersion
    changed = true
  }
  if (Array.isArray(onlineUsers)) {
    const nextStr = JSON.stringify(onlineUsers)
    if (nextStr !== JSON.stringify(onlineUsersList)) {
      onlineUsersList = onlineUsers
      changed = true
    }
  }
  const onlineSet = new Set((onlineUsersList || []).map((u) => String(u).toLowerCase()))
  const activeMe = getTabScopedUsername()
  const localProfilesBefore = readJson(STORAGE_KEYS.profiles, SEED_PROFILES)
  const localMeProfile =
    activeMe && !deletedLocally.has(activeMe.toLowerCase())
      ? localProfilesBefore.find((p) => String(p.username || '').toLowerCase() === activeMe.toLowerCase())
      : null

  SHARED_SYNC_KEY_MAP.forEach(([field, storageKey]) => {
    if (serverState[field] !== undefined) {
      let nextVal = serverState[field]
      if (field === 'profiles' && Array.isArray(nextVal)) {
        if (pendingProfileRename) {
          const { from, to } = pendingProfileRename
          nextVal = nextVal.map((p) => (sanitizeUsername(p?.username) === from ? { ...p, username: to } : p))
        }
        nextVal = nextVal.filter(
          (p) =>
            !deletedLocally.has(String(p.username || '').toLowerCase()) &&
            !LEGACY_DEMO_USERNAMES.has(String(p.username || '').toLowerCase())
        )
        const hasMe =
          localMeProfile &&
          nextVal.some((p) => String(p.username || '').toLowerCase() === localMeProfile.username.toLowerCase())
        if (localMeProfile && !hasMe) {
          nextVal = [localMeProfile, ...nextVal]
          if (!pendingProfileRename && Date.now() - lastProfileResyncAt > 5000) {
            lastProfileResyncAt = Date.now()
            pushMutation('create_profile', { profile: localMeProfile, idempotentSync: true }, localMeProfile.username)
          }
        }
        nextVal = nextVal.map((p) => ({
          ...p,
          online: onlineSet.has(String(p.username || '').toLowerCase()),
        }))
      }
      if (field === 'follows' && Array.isArray(nextVal)) {
        const seenFollows = new Set()
        const normalized = []
        nextVal.forEach((f) => {
          const flw = sanitizeUsername(f?.follower || '')
          const flg = sanitizeUsername(f?.following || '')
          if (!flw || !flg || flw === flg) return
          const key = `${flw}::${flg}`
          if (seenFollows.has(key)) return
          seenFollows.add(key)
          normalized.push({ follower: flw, following: flg })
        })
        if (pendingFollowOverrides.size > 0) {
          pendingFollowOverrides.forEach((desired, key) => {
            const [flw, flg] = key.split('::')
            if (!flw || !flg) return
            const idx = normalized.findIndex((item) => item.follower === flw && item.following === flg)
            if (desired && idx < 0) normalized.push({ follower: flw, following: flg })
            if (!desired && idx >= 0) normalized.splice(idx, 1)
          })
        }
        nextVal = normalized
      }
      if (field === 'posts' && Array.isArray(nextVal)) {
        const seenPosts = new Set()
        nextVal = nextVal.filter((p) => {
          if (!p?.id || seenPosts.has(p.id)) return false
          seenPosts.add(p.id)
          return !LEGACY_DEMO_USERNAMES.has(String(p.author_username || '').toLowerCase())
        })
      }
      if (field === 'rooms' && Array.isArray(nextVal)) {
        nextVal = nextVal.filter((r) => !['event-EV-101', 'event-EV-104'].includes(r.id))
      }
      if (field === 'events' && Array.isArray(nextVal)) {
        const serverIds = new Set(nextVal.map((e) => e.id))
        const recentLocalEvents = readJson(STORAGE_KEYS.events, []).filter(
          (e) =>
            String(e.id || '').startsWith('EV-USR-') &&
            !serverIds.has(e.id) &&
            e.created_at &&
            Date.now() - new Date(e.created_at).getTime() < 20000
        )
        if (recentLocalEvents.length > 0) {
          nextVal = [...recentLocalEvents, ...nextVal]
        }
      }
      const prevRaw = readJson(storageKey, null)
      if (JSON.stringify(prevRaw) !== JSON.stringify(nextVal)) {
        changed = true
      }
      writeJson(storageKey, nextVal)
    }
  })
  return changed
}

async function pullRemoteState(force = false) {
  if (typeof window === 'undefined' || typeof fetch === 'undefined' || !hasBackendApi() || syncInFlight) return
  syncInFlight = true
  try {
    const qs = !force && serverVersion > 0 ? `?since_version=${serverVersion}` : ''
    const res = await fetch(`${API_BASE}/community/state${qs}`)
    const ct = res.headers.get('content-type') || ''
    if (!res.ok || !ct.includes('application/json')) return
    const data = await res.json()
    if (!data?.ok) return

    if (!hasLiveBackend) {
      hasLiveBackend = true
      connectCommunityWebSocket()
      const activeMe = getTabScopedUsername()
      if (activeMe) sendWsPresence(activeMe)
    }

    if (data.version === 0) {
      const seedRes = await fetch(`${API_BASE}/community/seed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: buildSeedSnapshot() }),
      })
      const seedCt = seedRes.headers.get('content-type') || ''
      if (seedRes.ok && seedCt.includes('application/json')) {
        const seeded = await seedRes.json()
        if (applyServerState(seeded.state, seeded.version, seeded.online_users)) {
          notifyChange(false)
        }
      }
      return
    }

    if (data.unchanged) {
      const onlineChanged =
        Array.isArray(data.online_users) &&
        JSON.stringify(data.online_users) !== JSON.stringify(onlineUsersList)
      if (onlineChanged) {
        onlineUsersList = data.online_users
        notifyChange(false)
      }
      return
    }

    if (applyServerState(data.state, data.version, data.online_users)) {
      notifyChange(false)
    }
  } catch {
    // Graceful offline / test fallback when backend is unreachable
  } finally {
    syncInFlight = false
  }
}

function getCommunityWsUrl() {
  if (typeof window === 'undefined') return null
  try {
    const resolved = new URL(API_BASE, window.location.origin)
    const wsProto = resolved.protocol === 'https:' ? 'wss:' : 'ws:'
    const basePath = resolved.pathname === '/' ? '' : resolved.pathname.replace(/\/+$/, '')
    return `${wsProto}//${resolved.host}${basePath}/community/ws`
  } catch {
    return null
  }
}

function connectCommunityWebSocket() {
  if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return
  const wsUrl = getCommunityWsUrl()
  if (!wsUrl) return
  if (wsSocket && (wsSocket.readyState === WebSocket.OPEN || wsSocket.readyState === WebSocket.CONNECTING)) {
    return
  }
  try {
    wsSocket = new WebSocket(wsUrl)
    wsSocket.onopen = () => {
      wsConnected = true
      if (wsReconnectTimer) {
        clearTimeout(wsReconnectTimer)
        wsReconnectTimer = null
      }
      const me = getTabScopedUsername()
      if (me && wsSocket?.readyState === WebSocket.OPEN) {
        wsSocket.send(JSON.stringify({ type: 'presence', username: me }))
      }
      notifyChange(false)
    }
    wsSocket.onmessage = (evt) => {
      try {
        const pkt = JSON.parse(evt.data)
        if (pkt?.type === 'sync') {
          if (pkt.version === 0) {
            pullRemoteState(true)
            return
          }
          if (applyServerState(pkt.state, pkt.version, pkt.online_users)) {
            notifyChange(false)
          } else {
            notifyChange(false)
          }
        } else if (pkt?.type === 'typing') {
          typingListeners.forEach((fn) => {
            try {
              fn(pkt)
            } catch {}
          })
        }
      } catch {}
    }
    wsSocket.onclose = () => {
      wsConnected = false
      wsSocket = null
      notifyChange(false)
      if (!wsReconnectTimer) {
        wsReconnectTimer = setTimeout(() => {
          wsReconnectTimer = null
          connectCommunityWebSocket()
        }, 2500)
      }
    }
    wsSocket.onerror = () => {
      wsConnected = false
    }
  } catch {}
}

function sendWsPresence(username) {
  if (!wsSocket || wsSocket.readyState !== WebSocket.OPEN) {
    connectCommunityWebSocket()
  }
  if (!username) return
  if (wsSocket && wsSocket.readyState === WebSocket.OPEN) {
    try {
      wsSocket.send(JSON.stringify({ type: 'presence', username }))
    } catch {}
  }
}

function pushMutation(op, payload = {}, explicitActor = null, onSettled = null) {
  if (typeof window === 'undefined' || typeof fetch === 'undefined' || !hasBackendApi()) {
    if (typeof onSettled === 'function') onSettled()
    return Promise.resolve()
  }
  const actor = explicitActor !== null ? explicitActor : getTabScopedUsername()
  const isRename = op === 'update_profile' && payload?.nextUsername && payload?.username && payload.nextUsername !== payload.username
  const queueKey = isRename
    ? `rename::${actor}`
    : op === 'toggle_follow' && payload?.target
    ? `follow::${actor}::${payload.target}`
    : op === 'update_profile'
    ? `profile::${actor}`
    : 'default'

  const bodyStr = JSON.stringify({ op, actor: actor || '', payload })
  const run = async () => {
    try {
      const res = await fetch(`${API_BASE}/community/mutate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr,
        keepalive: bodyStr.length < 60000,
      })
      if (!res.ok) return
      const data = await res.json()
      if (typeof onSettled === 'function') onSettled()
      if (data?.ok && data.state) {
        applyServerState(data.state, data.version, data.online_users)
        notifyChange(true)
      }
    } catch {
    } finally {
      if (typeof onSettled === 'function') onSettled()
    }
  }
  const prev = isRename
    ? Promise.all(Array.from(keyedMutationQueues.values()).map((p) => p.catch(() => {})))
    : keyedMutationQueues.get(queueKey) || Promise.resolve()
  const next = prev.then(run, run)
  keyedMutationQueues.set(queueKey, next)
  return next
}

async function sendPresencePing(username) {
  if (typeof window === 'undefined' || typeof fetch === 'undefined' || !username || !hasBackendApi()) return
  sendWsPresence(username)
  try {
    const res = await fetch(`${API_BASE}/community/presence`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username }),
    })
    const ct = res.headers.get('content-type') || ''
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json()
      if (Array.isArray(data?.online_users)) {
        onlineUsersList = data.online_users
      }
    }
  } catch {}
}

function initRemoteSync() {
  if (remoteSyncBooted || typeof window === 'undefined') return
  remoteSyncBooted = true

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      broadcastChannel = new BroadcastChannel('urbanpulse_community_sync')
      broadcastChannel.onmessage = () => notifyChange(false)
    } catch {}
  }

  window.addEventListener('storage', (e) => {
    if (e.key && e.key.startsWith('up_')) notifyChange(false)
  })
  window.addEventListener('focus', () => {
    if (hasLiveBackend) pullRemoteState(false)
  })

  if (!hasBackendApi()) return

  pullRemoteState(true)

  setInterval(() => {
    if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
      if (hasLiveBackend) pullRemoteState(false)
    }
  }, 3000)

  setInterval(() => {
    const me = getTabScopedUsername()
    if (hasLiveBackend && me && (typeof document === 'undefined' || document.visibilityState !== 'hidden')) {
      sendPresencePing(me)
    }
  }, 15000)
}

function ensureSeeded() {
  if (typeof window === 'undefined') return
  const already = localStorage.getItem(STORAGE_KEYS.initialized)
  if (!already) {
    writeJson(STORAGE_KEYS.profiles, SEED_PROFILES)
    writeJson(STORAGE_KEYS.follows, SEED_FOLLOWS)
    writeJson(STORAGE_KEYS.blocks, [])
    writeJson(STORAGE_KEYS.posts, SEED_POSTS)
    writeJson(STORAGE_KEYS.comments, SEED_COMMENTS)
    writeJson(STORAGE_KEYS.likes, SEED_LIKES)
    writeJson(STORAGE_KEYS.savedPosts, [])
    writeJson(STORAGE_KEYS.events, SEED_EVENTS)
    writeJson(STORAGE_KEYS.eventSubmissions, [])
    writeJson(STORAGE_KEYS.reports, [])
    writeJson(STORAGE_KEYS.rooms, SEED_ROOMS)
    writeJson(STORAGE_KEYS.roomMessages, SEED_ROOM_MESSAGES)
    writeJson(STORAGE_KEYS.roomReadAt, {})
    writeJson(STORAGE_KEYS.dmThreads, SEED_DM_THREADS)
    writeJson(STORAGE_KEYS.dmMessages, SEED_DM_MESSAGES)
    writeJson(STORAGE_KEYS.notifications, SEED_NOTIFICATIONS)
    writeJson(STORAGE_KEYS.postRateLimits, {})
    localStorage.setItem(STORAGE_KEYS.initialized, '1')
  }
  initRemoteSync()
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(Math.min(1, a)))
}

export const localStore = {
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  getOnlineUsers() {
    ensureSeeded()
    const me = getTabScopedUsername()
    const set = new Set((onlineUsersList || []).map((u) => String(u).toLowerCase()))
    if (me) set.add(me.toLowerCase())
    return Array.from(set)
  },

  getRealtimeStatus() {
    ensureSeeded()
    return wsConnected ? 'live' : 'sync'
  },

  subscribeTyping(fn) {
    typingListeners.add(fn)
    return () => typingListeners.delete(fn)
  },

  sendTypingIndicator({ channelId = null, threadId = null } = {}) {
    const me = this.getCurrentUsername()
    if (!me) return
    if (wsSocket && wsSocket.readyState === WebSocket.OPEN) {
      try {
        wsSocket.send(JSON.stringify({ type: 'typing', username: me, channelId, threadId }))
      } catch {}
    }
  },

  refreshSync() {
    ensureSeeded()
    return pullRemoteState(true)
  },

  syncNow() {
    ensureSeeded()
    if (!wsSocket || wsSocket.readyState !== WebSocket.OPEN) {
      connectCommunityWebSocket()
    }
    return pullRemoteState(true)
  },

  // ------------------------------------------------------------------
  // Profiles & Auth Session
  // ------------------------------------------------------------------
  getCurrentUsername() {
    ensureSeeded()
    return getTabScopedUsername()
  },

  getCurrentProfile() {
    ensureSeeded()
    const username = this.getCurrentUsername()
    if (!username) return null
    const profiles = readJson(STORAGE_KEYS.profiles, SEED_PROFILES)
    return profiles.find((p) => p.username === username) || null
  },

  switchCurrentUser(username) {
    ensureSeeded()
    const clean = sanitizeUsername(username)
    const profiles = readJson(STORAGE_KEYS.profiles, SEED_PROFILES)
    const found = profiles.find((p) => p.username === clean)
    if (!found) throw new Error('Profile not found')
    setTabScopedUsername(found.username)
    sendPresencePing(found.username)
    notifyChange()
    return found
  },

  signOutCurrentUser() {
    ensureSeeded()
    const prev = getTabScopedUsername()
    setTabScopedUsername('')
    try {
      localStorage.removeItem(STORAGE_KEYS.currentUser)
    } catch {}
    if (prev && typeof fetch !== 'undefined' && hasBackendApi()) {
      fetch(`${API_BASE}/community/offline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: prev }),
      }).catch(() => {})
    }
    notifyChange()
  },

  createProfile(payload) {
    ensureSeeded()
    const username = sanitizeUsername(payload.username)
    if (!username || username.length < 3) {
      throw new Error('Username must be at least 3 letters/numbers (a-z, 0-9, _).')
    }
    const name = sanitizeText(payload.name, 60)
    if (!name || name.length < 2) {
      throw new Error('Display name is required.')
    }
    if (!payload.confirmed18Plus) {
      throw new Error('Please confirm you are 18+ and agree to community safety rules.')
    }
    const bio = sanitizeText(payload.bio || '', 300)
    const piiErr = containsPhoneOrPrivateAddress(`${bio} ${payload.headline || ''}`)
    if (piiErr) throw new Error(piiErr)

    const profiles = readJson(STORAGE_KEYS.profiles, SEED_PROFILES)
    if (profiles.some((p) => p.username.toLowerCase() === username)) {
      throw new Error(`@${username} is already taken. Try another username.`)
    }

    const skills = Array.isArray(payload.skills)
      ? payload.skills.map((s) => sanitizeText(s, 32)).filter(Boolean)
      : String(payload.skills || '')
          .split(',')
          .map((s) => sanitizeText(s, 32))
          .filter(Boolean)

    const interests = Array.isArray(payload.interests)
      ? payload.interests.map((s) => sanitizeText(s, 32)).filter(Boolean)
      : String(payload.interests || '')
          .split(',')
          .map((s) => sanitizeText(s, 32))
          .filter(Boolean)

    const newProfile = {
      username,
      name,
      branch: sanitizeText(payload.branch || 'Computer Science', 60),
      year: sanitizeText(payload.year || '3rd Year', 24),
      college: sanitizeText(payload.college || 'Belagavi Campus', 80),
      headline: sanitizeText(payload.headline || `${payload.branch || 'Student'} at ${payload.college || 'Belagavi'}`, 120),
      bio,
      avatarUrl: payload.avatarUrl || '',
      color: payload.color || '#930400',
      skills,
      interests,
      projects: [],
      experience: [],
      achievements: [],
      openToCollaborate: payload.openToCollaborate !== false,
      role: 'member',
      online: true,
      createdAt: new Date().toISOString(),
    }

    writeJson(STORAGE_KEYS.profiles, [newProfile, ...profiles])
    setTabScopedUsername(newProfile.username)

    // Welcome notification
    const welcomeNotif = this.addNotification({
      recipient_username: newProfile.username,
      type: 'welcome',
      title: `Welcome to UrbanPulse Belagavi, @${newProfile.username}!`,
      body: 'Explore Campus Events, run City Check before planning meetups, or connect with peers.',
      target_id: null,
    }, { skipRemote: true })

    pushMutation('create_profile', { profile: newProfile, welcomeNotification: welcomeNotif }, newProfile.username)
    sendPresencePing(newProfile.username)
    notifyChange()
    return newProfile
  },

  updateProfile(username, patch) {
    ensureSeeded()
    const target = sanitizeUsername(username)
    const me = this.getCurrentUsername()
    if (target !== me) {
      throw new Error('You can only edit your own profile.')
    }
    const profiles = readJson(STORAGE_KEYS.profiles, SEED_PROFILES)
    const idx = profiles.findIndex((p) => sanitizeUsername(p.username) === target)
    if (idx === -1) throw new Error('Profile not found')

    let nextUsername = target
    if (patch.username !== undefined) {
      const cleaned = sanitizeUsername(patch.username).replace(/^\.+|\.+$/g, '').replace(/\.{2,}/g, '.')
      if (cleaned.length < 3) {
        throw new Error('Username must be at least 3 characters (letters, numbers, _ or .).')
      }
      if (cleaned !== target && profiles.some((p, i) => i !== idx && sanitizeUsername(p.username) === cleaned)) {
        throw new Error(`@${cleaned} is already taken.`)
      }
      nextUsername = cleaned
    }

    const piiErr = containsPhoneOrPrivateAddress(`${patch.bio || ''} ${patch.headline || ''}`)
    if (piiErr) throw new Error(piiErr)

    const existing = profiles[idx]
    const updated = {
      ...existing,
      username: nextUsername,
      name: patch.name !== undefined ? sanitizeText(patch.name, 60) : existing.name,
      branch: patch.branch !== undefined ? sanitizeText(patch.branch, 60) : existing.branch,
      year: patch.year !== undefined ? sanitizeText(patch.year, 24) : existing.year,
      college: patch.college !== undefined ? sanitizeText(patch.college, 80) : existing.college,
      headline: patch.headline !== undefined ? sanitizeText(patch.headline, 120) : existing.headline,
      bio: patch.bio !== undefined ? sanitizeText(patch.bio, 300) : existing.bio,
      avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : existing.avatarUrl,
      skills: patch.skills !== undefined
        ? patch.skills.map((s) => sanitizeText(s, 32)).filter(Boolean)
        : existing.skills,
      interests: patch.interests !== undefined
        ? patch.interests.map((s) => sanitizeText(s, 32)).filter(Boolean)
        : existing.interests,
      projects: patch.projects !== undefined
        ? patch.projects.map((pr) => ({
            title: sanitizeText(pr.title, 80),
            desc: sanitizeText(pr.desc, 220),
            link: sanitizeUrl(pr.link),
          }))
        : existing.projects,
      experience: patch.experience !== undefined
        ? patch.experience.map((ex) => ({
            role: sanitizeText(ex.role, 80),
            org: sanitizeText(ex.org, 80),
            period: sanitizeText(ex.period, 40),
          }))
        : existing.experience,
      achievements: patch.achievements !== undefined
        ? patch.achievements.map((a) => sanitizeText(a, 140)).filter(Boolean)
        : existing.achievements,
      openToCollaborate: patch.openToCollaborate !== undefined ? Boolean(patch.openToCollaborate) : existing.openToCollaborate,
    }
    profiles[idx] = updated
    writeJson(STORAGE_KEYS.profiles, profiles)

    if (nextUsername !== target) {
      const renameMatch = (v) => sanitizeUsername(v) === target
      writeJson(
        STORAGE_KEYS.follows,
        readJson(STORAGE_KEYS.follows, SEED_FOLLOWS).map((f) => ({
          follower: renameMatch(f.follower) ? nextUsername : sanitizeUsername(f.follower),
          following: renameMatch(f.following) ? nextUsername : sanitizeUsername(f.following),
        }))
      )
      writeJson(
        STORAGE_KEYS.posts,
        readJson(STORAGE_KEYS.posts, SEED_POSTS).map((p) =>
          renameMatch(p.author_username) ? { ...p, author_username: nextUsername } : p
        )
      )
      writeJson(
        STORAGE_KEYS.comments,
        readJson(STORAGE_KEYS.comments, SEED_COMMENTS).map((c) =>
          renameMatch(c.author_username) ? { ...c, author_username: nextUsername } : c
        )
      )
      writeJson(
        STORAGE_KEYS.likes,
        readJson(STORAGE_KEYS.likes, SEED_LIKES).map((l) =>
          renameMatch(l.username) ? { ...l, username: nextUsername } : l
        )
      )
      writeJson(
        STORAGE_KEYS.roomMessages,
        readJson(STORAGE_KEYS.roomMessages, SEED_ROOM_MESSAGES).map((m) =>
          renameMatch(m.author_username || m.sender_username)
            ? { ...m, author_username: nextUsername, sender_username: nextUsername }
            : m
        )
      )
      writeJson(
        STORAGE_KEYS.dmThreads,
        readJson(STORAGE_KEYS.dmThreads, SEED_DM_THREADS).map((t) => ({
          ...t,
          participants: (t.participants || []).map((u) => (renameMatch(u) ? nextUsername : u)),
        }))
      )
      writeJson(
        STORAGE_KEYS.dmMessages,
        readJson(STORAGE_KEYS.dmMessages, SEED_DM_MESSAGES).map((m) => ({
          ...m,
          sender_username: renameMatch(m.sender_username) ? nextUsername : m.sender_username,
          recipient_username: renameMatch(m.recipient_username) ? nextUsername : m.recipient_username,
        }))
      )
      writeJson(
        STORAGE_KEYS.notifications,
        readJson(STORAGE_KEYS.notifications, SEED_NOTIFICATIONS).map((n) => ({
          ...n,
          recipient_username: renameMatch(n.recipient_username) ? nextUsername : n.recipient_username,
          target_id: renameMatch(n.target_id) ? nextUsername : n.target_id,
        }))
      )
      try {
        ;[STORAGE_KEYS.savedPosts, STORAGE_KEYS.blocks, STORAGE_KEYS.roomReadAt].forEach((baseKey) => {
          const oldVal = localStorage.getItem(`${baseKey}__${target}`)
          if (oldVal !== null) {
            localStorage.setItem(`${baseKey}__${nextUsername}`, oldVal)
            localStorage.removeItem(`${baseKey}__${target}`)
          }
        })
      } catch {}
      setTabScopedUsername(nextUsername)
      sendWsPresence(nextUsername)
    }

    if (nextUsername !== target) {
      pendingProfileRename = { from: target, to: nextUsername }
      lastProfileResyncAt = Date.now()
    }
    pushMutation(
      'update_profile',
      { username: target, nextUsername, patch: updated },
      target,
      nextUsername !== target
        ? () => {
            pendingProfileRename = null
          }
        : null
    )
    notifyChange()
    return updated
  },

  deleteProfile(username) {
    ensureSeeded()
    const target = sanitizeUsername(username)
    const me = this.getCurrentUsername()
    if (!target || target !== me) {
      throw new Error('You can only delete your own active account.')
    }
    deletedLocally.add(target.toLowerCase())

    const profiles = readJson(STORAGE_KEYS.profiles, SEED_PROFILES).filter(
      (p) => String(p.username || '').toLowerCase() !== target.toLowerCase()
    )
    writeJson(STORAGE_KEYS.profiles, profiles)

    const follows = readJson(STORAGE_KEYS.follows, SEED_FOLLOWS).filter(
      (f) =>
        String(f.follower || '').toLowerCase() !== target.toLowerCase() &&
        String(f.following || '').toLowerCase() !== target.toLowerCase()
    )
    writeJson(STORAGE_KEYS.follows, follows)

    const posts = readJson(STORAGE_KEYS.posts, SEED_POSTS)
    const removedIds = new Set(
      posts.filter((p) => String(p.author_username || '').toLowerCase() === target.toLowerCase()).map((p) => p.id)
    )
    writeJson(
      STORAGE_KEYS.posts,
      posts.filter((p) => String(p.author_username || '').toLowerCase() !== target.toLowerCase())
    )
    writeJson(
      STORAGE_KEYS.comments,
      readJson(STORAGE_KEYS.comments, SEED_COMMENTS).filter(
        (c) => String(c.author_username || '').toLowerCase() !== target.toLowerCase() && !removedIds.has(c.post_id)
      )
    )
    writeJson(
      STORAGE_KEYS.likes,
      readJson(STORAGE_KEYS.likes, SEED_LIKES).filter(
        (l) => String(l.username || '').toLowerCase() !== target.toLowerCase() && !removedIds.has(l.post_id)
      )
    )
    writeJson(
      STORAGE_KEYS.roomMessages,
      readJson(STORAGE_KEYS.roomMessages, SEED_ROOM_MESSAGES).filter(
        (m) => String(m.author_username || '').toLowerCase() !== target.toLowerCase()
      )
    )
    const dmThreads = readJson(STORAGE_KEYS.dmThreads, SEED_DM_THREADS)
    const removedThreadIds = new Set(
      dmThreads
        .filter((t) => (t.participants || []).some((u) => String(u || '').toLowerCase() === target.toLowerCase()))
        .map((t) => t.id)
    )
    writeJson(STORAGE_KEYS.dmThreads, dmThreads.filter((t) => !removedThreadIds.has(t.id)))
    writeJson(
      STORAGE_KEYS.dmMessages,
      readJson(STORAGE_KEYS.dmMessages, SEED_DM_MESSAGES).filter(
        (m) =>
          !removedThreadIds.has(m.thread_id) &&
          String(m.sender_username || '').toLowerCase() !== target.toLowerCase() &&
          String(m.recipient_username || '').toLowerCase() !== target.toLowerCase()
      )
    )
    writeJson(
      STORAGE_KEYS.notifications,
      readJson(STORAGE_KEYS.notifications, SEED_NOTIFICATIONS).filter(
        (n) => String(n.recipient_username || '').toLowerCase() !== target.toLowerCase()
      )
    )

    setTabScopedUsername('')
    try {
      localStorage.removeItem(STORAGE_KEYS.currentUser)
    } catch {}
    onlineUsersList = (onlineUsersList || []).filter((u) => String(u).toLowerCase() !== target.toLowerCase())

    pushMutation('delete_profile', { username: target }, target)
    if (typeof fetch !== 'undefined' && hasBackendApi()) {
      fetch(`${API_BASE}/community/offline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: target }),
      }).catch(() => {})
    }
    notifyChange()
    return true
  },

  listProfiles({ q = '' } = {}) {
    ensureSeeded()
    const profiles = readJson(STORAGE_KEYS.profiles, SEED_PROFILES)
    const blocked = this.getBlockedUsers()
    const query = q.trim().toLowerCase().replace(/^@+/, '')
    return profiles
      .filter((p) => !blocked.includes(p.username))
      .filter((p) => {
        if (!query) return true
        const haystack = `${p.username} ${p.name} ${p.college} ${p.branch} ${p.headline || ''} ${(p.interests || []).join(' ')}`.toLowerCase()
        return haystack.includes(query)
      })
  },

  getProfile(username) {
    ensureSeeded()
    const clean = sanitizeUsername(username)
    const profiles = readJson(STORAGE_KEYS.profiles, SEED_PROFILES)
    return profiles.find((p) => p.username === clean) || null
  },

  getSuggestedProfiles(username, limit = 5) {
    ensureSeeded()
    const me = this.getProfile(username || this.getCurrentUsername())
    const profiles = this.listProfiles()
    const mySet = new Set([
      ...(me?.skills || []).map((s) => s.toLowerCase()),
      ...(me?.interests || []).map((s) => s.toLowerCase()),
    ])
    const following = new Set(this.getFollowing(me?.username || ''))

    return profiles
      .filter((p) => p.username !== me?.username)
      .map((p) => {
        const theirSet = [
          ...(p.skills || []).map((s) => s.toLowerCase()),
          ...(p.interests || []).map((s) => s.toLowerCase()),
        ]
        const shared = [...new Set(theirSet.filter((t) => mySet.has(t)))]
        const unionSize = new Set([...mySet, ...theirSet]).size || 1
        const score = Number((shared.length / unionSize + (p.openToCollaborate ? 0.15 : 0)).toFixed(2))
        return {
          ...p,
          sharedTraits: shared,
          matchScore: Math.min(0.99, Math.max(0.2, score)),
          isFollowing: following.has(p.username),
        }
      })
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, limit)
  },

  // ------------------------------------------------------------------
  // Follows & Blocks
  // ------------------------------------------------------------------
  getFollowers(username) {
    ensureSeeded()
    const clean = sanitizeUsername(username)
    if (!clean) return []
    const follows = readJson(STORAGE_KEYS.follows, SEED_FOLLOWS)
    const set = new Set()
    follows.forEach((f) => {
      if (sanitizeUsername(f?.following) === clean) {
        const flw = sanitizeUsername(f?.follower)
        if (flw && flw !== clean) set.add(flw)
      }
    })
    return Array.from(set)
  },

  getFollowing(username) {
    ensureSeeded()
    const clean = sanitizeUsername(username)
    if (!clean) return []
    const follows = readJson(STORAGE_KEYS.follows, SEED_FOLLOWS)
    const set = new Set()
    follows.forEach((f) => {
      if (sanitizeUsername(f?.follower) === clean) {
        const flg = sanitizeUsername(f?.following)
        if (flg && flg !== clean) set.add(flg)
      }
    })
    return Array.from(set)
  },

  isFollowing(targetUsername) {
    const me = this.getCurrentUsername()
    const target = sanitizeUsername(targetUsername)
    if (!me || !target) return false
    return this.getFollowing(me).includes(target)
  },

  toggleFollow(targetUsername) {
    ensureSeeded()
    const me = sanitizeUsername(this.getCurrentUsername())
    const target = sanitizeUsername(targetUsername)
    if (!me || !target || me === target) return false
    const follows = readJson(STORAGE_KEYS.follows, SEED_FOLLOWS).filter((f) => f?.follower && f?.following)
    const currentlyFollowing = follows.some(
      (f) => sanitizeUsername(f.follower) === me && sanitizeUsername(f.following) === target
    )
    const nowFollowing = !currentlyFollowing
    const nextFollows = follows.filter(
      (f) => !(sanitizeUsername(f.follower) === me && sanitizeUsername(f.following) === target)
    )
    let followNotif = null
    if (nowFollowing) {
      nextFollows.push({ follower: me, following: target })
      followNotif = this.addNotification(
        {
          recipient_username: target,
          type: 'follow',
          title: `@${me} started following you`,
          body: 'Check their profile and shared interests.',
          target_id: me,
        },
        { skipRemote: true }
      )
    }
    const overrideKey = `${me}::${target}`
    pendingFollowOverrides.set(overrideKey, nowFollowing)
    writeJson(STORAGE_KEYS.follows, nextFollows)
    pushMutation('toggle_follow', { target, follow: nowFollowing, notification: followNotif }, me, () => {
      pendingFollowOverrides.delete(overrideKey)
    })
    notifyChange()
    return nowFollowing
  },

  getBlockedUsers() {
    ensureSeeded()
    const raw = readJson(getScopedUserKey(STORAGE_KEYS.blocks), null)
    if (Array.isArray(raw)) return raw
    return readJson(STORAGE_KEYS.blocks, [])
  },

  blockUser(targetUsername) {
    ensureSeeded()
    const target = sanitizeUsername(targetUsername)
    const me = this.getCurrentUsername()
    if (!target || target === me) return
    const key = getScopedUserKey(STORAGE_KEYS.blocks)
    const list = this.getBlockedUsers().slice()
    if (!list.includes(target)) {
      list.push(target)
      writeJson(key, list)
      // Remove mutual follows
      const follows = readJson(STORAGE_KEYS.follows, SEED_FOLLOWS).filter(
        (f) => !(f.follower === me && f.following === target) && !(f.follower === target && f.following === me)
      )
      writeJson(STORAGE_KEYS.follows, follows)
      notifyChange()
    }
  },

  unblockUser(targetUsername) {
    ensureSeeded()
    const target = sanitizeUsername(targetUsername)
    const key = getScopedUserKey(STORAGE_KEYS.blocks)
    const list = this.getBlockedUsers().filter((u) => u !== target)
    writeJson(key, list)
    notifyChange()
  },

  // ------------------------------------------------------------------
  // Community Posts, Comments, Likes, Saves
  // ------------------------------------------------------------------
  listPosts({ type = 'all', area = 'all', q = '', tag = '', followingOnly = false, author = '' } = {}) {
    ensureSeeded()
    const posts = readJson(STORAGE_KEYS.posts, SEED_POSTS)
    const comments = readJson(STORAGE_KEYS.comments, SEED_COMMENTS)
    const likes = readJson(STORAGE_KEYS.likes, SEED_LIKES)
    const saved = readJson(getScopedUserKey(STORAGE_KEYS.savedPosts), [])
    const blocked = this.getBlockedUsers()
    const me = this.getCurrentUsername()
    const following = new Set(me ? this.getFollowing(me) : [])

    return posts
      .filter((p) => !blocked.includes(p.author_username))
      .filter((p) => !LEGACY_DEMO_USERNAMES.has(String(p.author_username || '').toLowerCase()))
      .filter((p) => (author ? p.author_username === sanitizeUsername(author) : true))
      .filter((p) => (type && type !== 'all' ? p.type === type : true))
      .filter((p) => (area && area !== 'all' ? (p.area || '').toLowerCase() === area.toLowerCase() : true))
      .filter((p) => (followingOnly && me ? following.has(p.author_username) || p.author_username === me : true))
      .filter((p) => (tag ? (p.tags || []).some((t) => t.toLowerCase() === tag.toLowerCase()) : true))
      .filter((p) => {
        if (!q.trim()) return true
        const needle = q.trim().toLowerCase()
        const hay = `${p.title} ${p.body} ${p.area} ${p.venue} ${(p.tags || []).join(' ')} ${p.author_username}`.toLowerCase()
        return hay.includes(needle)
      })
      .map((p) => {
        const postLikes = likes.filter((l) => l.post_id === p.id)
        const postComments = comments.filter((c) => c.post_id === p.id)
        return {
          ...p,
          likeCount: postLikes.length,
          likedByMe: Boolean(me && postLikes.some((l) => l.username === me)),
          savedByMe: saved.includes(p.id),
          commentCount: postComments.length,
        }
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  },

  createPost(payload) {
    ensureSeeded()
    const me = this.getCurrentUsername()
    if (!me) throw new Error('Create your profile before posting.')

    // Rate limit: 5 posts per hour per user
    const rateMap = readJson(STORAGE_KEYS.postRateLimits, {})
    const oneHourAgo = Date.now() - 60 * 60 * 1000
    const recentTimestamps = (rateMap[me] || []).filter((ts) => ts > oneHourAgo)
    if (recentTimestamps.length >= 5) {
      throw new Error('Rate limit reached: maximum 5 posts per hour. Please try again shortly.')
    }

    const title = sanitizeText(payload.title, 160)
    const body = sanitizeText(payload.body, 2000)
    const venue = sanitizeText(payload.venue || '', 140)
    const area = sanitizeText(payload.area || '', 80)

    if (!title || title.length < 4) throw new Error('Title must be at least 4 characters.')
    if (!body || body.length < 10) throw new Error('Description must be at least 10 characters.')

    const piiError = containsPhoneOrPrivateAddress(`${title} ${body} ${venue} ${payload.meta?.companyNote || ''}`)
    if (piiError) throw new Error(piiError)

    const tags = Array.isArray(payload.tags)
      ? payload.tags.map((t) => sanitizeText(t, 28).toLowerCase()).filter(Boolean)
      : String(payload.tags || '')
          .split(',')
          .map((t) => sanitizeText(t, 28).toLowerCase())
          .filter(Boolean)

    const newPost = {
      id: `post-${Date.now()}`,
      author_username: me,
      type: payload.type || 'ask',
      title,
      body,
      area,
      venue,
      lat: typeof payload.lat === 'number' ? payload.lat : null,
      lng: typeof payload.lng === 'number' ? payload.lng : null,
      event_time: payload.event_time || null,
      tags,
      status: 'open',
      meta: payload.meta || {},
      created_at: new Date().toISOString(),
    }

    const posts = readJson(STORAGE_KEYS.posts, SEED_POSTS)
    writeJson(STORAGE_KEYS.posts, [newPost, ...posts])

    rateMap[me] = [...recentTimestamps, Date.now()]
    writeJson(STORAGE_KEYS.postRateLimits, rateMap)

    pushMutation('create_post', { post: newPost }, me)
    notifyChange()
    return newPost
  },

  updatePost(postId, patch) {
    ensureSeeded()
    const me = this.getCurrentUsername()
    const posts = readJson(STORAGE_KEYS.posts, SEED_POSTS)
    const idx = posts.findIndex((p) => p.id === postId)
    if (idx === -1) throw new Error('Post not found')
    if (posts[idx].author_username !== me) {
      throw new Error('You can only edit your own posts.')
    }
    posts[idx] = { ...posts[idx], ...patch }
    writeJson(STORAGE_KEYS.posts, posts)
    pushMutation('update_post', { postId, patch }, me)
    notifyChange()
    return posts[idx]
  },

  toggleLike(postId) {
    ensureSeeded()
    const me = this.getCurrentUsername()
    if (!me) return false
    const likes = readJson(STORAGE_KEYS.likes, SEED_LIKES)
    const idx = likes.findIndex((l) => l.post_id === postId && l.username === me)
    let liked = false
    if (idx >= 0) {
      likes.splice(idx, 1)
    } else {
      likes.push({ post_id: postId, username: me })
      liked = true
    }
    writeJson(STORAGE_KEYS.likes, likes)
    pushMutation('toggle_like', { postId }, me)
    notifyChange()
    return liked
  },

  toggleSavePost(postId) {
    ensureSeeded()
    const key = getScopedUserKey(STORAGE_KEYS.savedPosts)
    const saved = readJson(key, [])
    const idx = saved.indexOf(postId)
    let isSaved = false
    if (idx >= 0) {
      saved.splice(idx, 1)
    } else {
      saved.push(postId)
      isSaved = true
    }
    writeJson(key, saved)
    notifyChange()
    return isSaved
  },

  getSavedPostIds() {
    ensureSeeded()
    return readJson(getScopedUserKey(STORAGE_KEYS.savedPosts), [])
  },

  listComments(postId) {
    ensureSeeded()
    const comments = readJson(STORAGE_KEYS.comments, SEED_COMMENTS)
    const blocked = this.getBlockedUsers()
    return comments
      .filter((c) => c.post_id === postId && !blocked.includes(c.author_username))
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  },

  addComment(postId, body) {
    ensureSeeded()
    const me = this.getCurrentUsername()
    if (!me) throw new Error('Create a profile to comment.')
    const clean = sanitizeText(body, 800)
    if (!clean) throw new Error('Comment cannot be empty.')
    const piiErr = containsPhoneOrPrivateAddress(clean)
    if (piiErr) throw new Error(piiErr)

    const comment = {
      id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      post_id: postId,
      author_username: me,
      body: clean,
      created_at: new Date().toISOString(),
    }
    const comments = readJson(STORAGE_KEYS.comments, SEED_COMMENTS)
    writeJson(STORAGE_KEYS.comments, [...comments, comment])

    const posts = readJson(STORAGE_KEYS.posts, SEED_POSTS)
    const parentPost = posts.find((p) => p.id === postId)
    let commentNotif = null
    if (parentPost && parentPost.author_username && parentPost.author_username !== me) {
      commentNotif = this.addNotification({
        recipient_username: parentPost.author_username,
        type: 'comment',
        title: `@${me} commented on "${parentPost.title.slice(0, 42)}"`,
        body: clean.slice(0, 120),
        target_id: postId,
      }, { skipRemote: true })
    }

    pushMutation('add_comment', { comment, notification: commentNotif }, me)
    notifyChange()
    return comment
  },

  // ------------------------------------------------------------------
  // Events Hub & Moderation Queue
  // ------------------------------------------------------------------
  listEvents({
    categories = [],
    area = 'all',
    price = 'all',
    source = 'all',
    dateWindow = 'all',
    dateFrom = '',
    dateTo = '',
    q = '',
    onlyInterested = false,
  } = {}) {
    ensureSeeded()
    const rawEvents = readJson(STORAGE_KEYS.events, SEED_EVENTS)
    // Filter out legacy fictional placeholder seed IDs (EV-101..EV-125) cached in older browsers
    const events = rawEvents.filter((e) => !/^EV-1(0[1-9]|1[0-9]|2[0-5])$/.test(String(e?.id || '')))
    const me = this.getCurrentUsername()
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000)

    // Upcoming weekend (Sat-Sun)
    const day = now.getDay()
    const daysToSat = day === 0 ? -1 : 6 - day
    const weekendStart = new Date(startOfToday.getTime() + daysToSat * 24 * 60 * 60 * 1000)
    const weekendEnd = new Date(weekendStart.getTime() + 2 * 24 * 60 * 60 * 1000)
    const next7End = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

    return events
      .filter((ev) => ev.status === 'approved')
      .filter((ev) => {
        if (categories.length > 0) {
          return categories.some((c) => c.toLowerCase() === (ev.category || '').toLowerCase())
        }
        return true
      })
      .filter((ev) => (area && area !== 'all' ? (ev.area || '').toLowerCase() === area.toLowerCase() : true))
      .filter((ev) => (price && price !== 'all' ? ev.price_type === price : true))
      .filter((ev) => (source && source !== 'all' ? (ev.source || '').toLowerCase() === source.toLowerCase() : true))
      .filter((ev) => (onlyInterested && me ? (ev.interested_users || []).includes(me) : true))
      .filter((ev) => {
        const dt = new Date(ev.start_datetime)
        const rawEnd = ev.end_datetime ? new Date(ev.end_datetime) : dt
        const endDt = !Number.isNaN(rawEnd.getTime()) && rawEnd >= dt ? rawEnd : dt
        if (dateWindow === 'today') return dt < endOfToday && endDt >= startOfToday
        if (dateWindow === 'weekend') return dt < weekendEnd && endDt >= weekendStart
        if (dateWindow === 'next7') return dt <= next7End && endDt >= now
        if (dateFrom && endDt < new Date(dateFrom)) return false
        if (dateTo && dt > new Date(dateTo + 'T23:59:59')) return false
        return true
      })
      .filter((ev) => {
        if (!q.trim()) return true
        const needle = q.trim().toLowerCase()
        const hay = `${ev.title} ${ev.category} ${ev.venue} ${ev.area} ${ev.organiser} ${ev.description} ${ev.source}`.toLowerCase()
        return hay.includes(needle)
      })
      .sort((a, b) => {
        const aStart = new Date(a.start_datetime).getTime()
        const bStart = new Date(b.start_datetime).getTime()
        const todayMs = startOfToday.getTime()
        const aOngoing = Number.isFinite(aStart) && aStart < todayMs
        const bOngoing = Number.isFinite(bStart) && bStart < todayMs
        if (aOngoing !== bOngoing) return aOngoing ? 1 : -1
        return aStart - bStart
      })
  },

  toggleInterestedEvent(eventId, eventSnapshot = null) {
    ensureSeeded()
    const me = this.getCurrentUsername() || 'guest'
    const events = readJson(STORAGE_KEYS.events, SEED_EVENTS)
    let idx = events.findIndex((e) => e.id === eventId)
    if (idx === -1 && eventSnapshot) {
      const seededEv = {
        ...eventSnapshot,
        id: eventId,
        status: 'approved',
        interested_users: [],
      }
      events.unshift(seededEv)
      idx = 0
    }
    if (idx === -1) return false
    const list = events[idx].interested_users || []
    let interested = false
    if (list.includes(me)) {
      events[idx].interested_users = list.filter((u) => u !== me)
    } else {
      events[idx].interested_users = [...list, me]
      interested = true
    }
    writeJson(STORAGE_KEYS.events, events)
    pushMutation('toggle_interested_event', { eventId }, me)
    notifyChange()
    return interested
  },

  attachEventPostUrl(eventId, postUrl, eventSnapshot = null) {
    ensureSeeded()
    const me = this.getCurrentUsername() || 'guest'
    const cleanUrl = sanitizeUrl(postUrl)
    if (!eventId || !cleanUrl) return null
    const events = readJson(STORAGE_KEYS.events, SEED_EVENTS)
    let idx = events.findIndex((e) => e.id === eventId || e.event_id === eventId)
    if (idx === -1 && eventSnapshot) {
      events.unshift({
        ...eventSnapshot,
        id: eventId,
        status: 'approved',
        interested_users: Array.isArray(eventSnapshot.interested_users) ? eventSnapshot.interested_users : [],
      })
      idx = 0
    }
    if (idx === -1) return null
    events[idx] = { ...events[idx], post_url: cleanUrl, link: cleanUrl }
    writeJson(STORAGE_KEYS.events, events)
    pushMutation('attach_event_post_url', { eventId, postUrl: cleanUrl, snapshot: eventSnapshot }, me)
    notifyChange()
    return events[idx]
  },

  submitEvent(payload) {
    ensureSeeded()
    const me = this.getCurrentUsername() || 'guest'
    const title = sanitizeText(payload.title, 140)
    if (!title || title.length < 3) throw new Error('Event title is required.')
    const description = sanitizeText(payload.description || '', 1500)
    const piiErr = containsPhoneOrPrivateAddress(`${title} ${description}`)
    if (piiErr) throw new Error(piiErr)

    const sizeToAttendance = {
      small: 80,
      medium: 250,
      large: 1200,
      'very large': 4000,
    }
    const expectedSize = payload.expected_size || 'medium'
    const expectedAttendance = Number(payload.expected_attendance) || sizeToAttendance[expectedSize] || 200

    const eventPayload = {
      title,
      category: payload.category || 'Meetup',
      start_datetime: payload.start_datetime,
      end_datetime: payload.end_datetime || new Date(new Date(payload.start_datetime).getTime() + 3 * 3600 * 1000).toISOString(),
      area: sanitizeText(payload.area || 'Camp', 80),
      venue: sanitizeText(payload.venue || 'Belagavi Campus', 140),
      lat: Number(payload.lat) || 15.8497,
      lng: Number(payload.lng) || 74.4977,
      organiser: sanitizeText(payload.organiser || 'Community Organiser', 100),
      description,
      link: sanitizeUrl(payload.link || ''),
      hashtags: Array.isArray(payload.hashtags)
        ? payload.hashtags.map((t) => sanitizeText(String(t).replace(/^#+/, ''), 32)).filter(Boolean)
        : String(payload.hashtags || '')
            .split(/[\s,]+/)
            .map((t) => sanitizeText(t.replace(/^#+/, ''), 32).toLowerCase().replace(/[^a-z0-9_]/g, ''))
            .filter(Boolean)
            .slice(0, 6),
      image: sanitizeUrl(payload.image || ''),
      price_type: payload.price_type === 'paid' ? 'paid' : 'free',
      price_amount: payload.price_type === 'paid' ? Number(payload.price_amount) || 100 : 0,
      source: payload.source && payload.source !== 'Direct' ? sanitizeText(payload.source, 40) : 'Community',
      expected_size: expectedSize,
      expected_attendance: expectedAttendance,
    }

    const approvedEvent = {
      id: `EV-USR-${Date.now()}`,
      ...eventPayload,
      status: 'approved',
      verified: true,
      submitted_by: me,
      interested_users: [me],
      created_at: new Date().toISOString(),
    }

    const sub = {
      id: `sub-${Date.now()}`,
      submitted_by: me,
      status: 'approved',
      reviewed_by: 'open-community',
      reviewed_at: new Date().toISOString(),
      created_at: approvedEvent.created_at,
      payload: eventPayload,
    }

    const events = readJson(STORAGE_KEYS.events, SEED_EVENTS)
    writeJson(STORAGE_KEYS.events, [approvedEvent, ...events])

    const subs = readJson(STORAGE_KEYS.eventSubmissions, [])
    writeJson(STORAGE_KEYS.eventSubmissions, [sub, ...subs])
    pushMutation('submit_event', { submission: sub, approvedEvent }, me)

    if (['large', 'very large'].includes(approvedEvent.expected_size) || approvedEvent.expected_attendance >= 400) {
      const rooms = readJson(STORAGE_KEYS.rooms, SEED_ROOMS)
      const slug = approvedEvent.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 26)
      if (!rooms.some((r) => r.eventId === approvedEvent.id || r.slug === slug)) {
        const autoRoom = {
          id: `event-${approvedEvent.id}`,
          slug,
          name: `#${slug}`,
          topic: `Event chat for ${approvedEvent.title} (${approvedEvent.area})`,
          eventId: approvedEvent.id,
          isAutoEvent: true,
        }
        writeJson(STORAGE_KEYS.rooms, [...rooms, autoRoom])
        pushMutation('create_room', { room: autoRoom }, me)
      }
    }

    notifyChange()
    return { ...sub, event: approvedEvent }
  },

  listEventSubmissions() {
    ensureSeeded()
    return readJson(STORAGE_KEYS.eventSubmissions, [])
  },

  reviewEventSubmission(subId, decision) {
    ensureSeeded()
    const reviewer = this.getCurrentProfile()
    if (!reviewer || !['admin', 'moderator'].includes(reviewer.role)) {
      throw new Error('Only moderators or admins can approve or reject submissions.')
    }
    const subs = readJson(STORAGE_KEYS.eventSubmissions, [])
    const idx = subs.findIndex((s) => s.id === subId)
    if (idx === -1) throw new Error('Submission not found')

    subs[idx] = {
      ...subs[idx],
      status: decision,
      reviewed_by: reviewer.username,
      reviewed_at: new Date().toISOString(),
    }
    writeJson(STORAGE_KEYS.eventSubmissions, subs)

    if (decision === 'approved') {
      const p = subs[idx].payload
      const newEvent = {
        id: `EV-${Date.now()}`,
        ...p,
        status: 'approved',
        submitted_by: subs[idx].submitted_by,
        interested_users: [subs[idx].submitted_by],
      }
      const events = readJson(STORAGE_KEYS.events, SEED_EVENTS)
      writeJson(STORAGE_KEYS.events, [newEvent, ...events])

      // Auto-create chat room if large / very large
      if (['large', 'very large'].includes(newEvent.expected_size) || newEvent.expected_attendance >= 1000) {
        const rooms = readJson(STORAGE_KEYS.rooms, SEED_ROOMS)
        const slug = newEvent.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 26)
        if (!rooms.some((r) => r.eventId === newEvent.id)) {
          rooms.push({
            id: `event-${newEvent.id}`,
            slug,
            name: `#${slug}`,
            topic: `Auto-room for ${newEvent.title} (${newEvent.area})`,
            eventId: newEvent.id,
            isAutoEvent: true,
          })
          writeJson(STORAGE_KEYS.rooms, rooms)
        }
      }

      // Trigger "Heads up" notifications if any existing post overlaps within 2km & ±3h
      const posts = readJson(STORAGE_KEYS.posts, SEED_POSTS)
      const savedIds = readJson(getScopedUserKey(STORAGE_KEYS.savedPosts), [])
      const evTime = new Date(newEvent.start_datetime).getTime()
      posts.forEach((post) => {
        if (typeof post.lat !== 'number' || typeof post.lng !== 'number' || !post.event_time) return
        const distM = haversineMeters(post.lat, post.lng, newEvent.lat, newEvent.lng)
        const diffHours = Math.abs(new Date(post.event_time).getTime() - evTime) / 3600000
        if (distM <= 2000 && diffHours <= 4) {
          const targets = new Set([post.author_username])
          if (savedIds.includes(post.id) && reviewer.username) {
            targets.add(this.getCurrentUsername())
          }
          targets.forEach((recipient) => {
            this.addNotification({
              recipient_username: recipient,
              type: 'city_check_alert',
              title: `Heads up: ${newEvent.title} added nearby`,
              body: `New event ${Math.round(distM)} m away in ${newEvent.area} overlaps "${post.title}". Run City Check for quieter alternatives.`,
              target_id: post.id,
            })
          })
        }
      })
      pushMutation('review_submission', { subId, decision, approvedEvent: newEvent }, reviewer.username)
    } else {
      pushMutation('review_submission', { subId, decision }, reviewer.username)
    }

    notifyChange()
    return subs[idx]
  },

  // ------------------------------------------------------------------
  // Reports Queue
  // ------------------------------------------------------------------
  createReport({ targetType, targetId, reason }) {
    ensureSeeded()
    const me = this.getCurrentUsername() || 'anonymous'
    const cleanReason = sanitizeText(reason, 400)
    if (!cleanReason) throw new Error('Please enter a reason for this report.')
    const reports = readJson(STORAGE_KEYS.reports, [])
    const rep = {
      id: `rep-${Date.now()}`,
      reporter_username: me,
      target_type: targetType,
      target_id: targetId,
      reason: cleanReason,
      status: 'open',
      created_at: new Date().toISOString(),
    }
    writeJson(STORAGE_KEYS.reports, [rep, ...reports])
    pushMutation('create_report', { report: rep }, me)
    notifyChange()
    return rep
  },

  listReports() {
    ensureSeeded()
    return readJson(STORAGE_KEYS.reports, [])
  },

  resolveReport(id, status = 'resolved') {
    ensureSeeded()
    const reviewer = this.getCurrentProfile()
    if (!reviewer || !['admin', 'moderator'].includes(reviewer.role)) {
      throw new Error('Only moderators or admins can resolve reports.')
    }
    const reports = readJson(STORAGE_KEYS.reports, [])
    const idx = reports.findIndex((r) => r.id === id)
    if (idx === -1) return null
    reports[idx].status = status
    writeJson(STORAGE_KEYS.reports, reports)
    pushMutation('resolve_report', { reportId: id, status }, reviewer.username)
    notifyChange()
    return reports[idx]
  },

  // ------------------------------------------------------------------
  // Rooms (Discord-style)
  // ------------------------------------------------------------------
  listRooms() {
    ensureSeeded()
    return readJson(STORAGE_KEYS.rooms, SEED_ROOMS).filter((r) => !['event-EV-101', 'event-EV-104'].includes(r.id))
  },

  createRoom({ name, topic = '' } = {}) {
    ensureSeeded()
    const me = this.getCurrentUsername()
    if (!me) throw new Error('Create a profile before creating channels.')
    const slug = sanitizeText(String(name || ''), 28)
      .toLowerCase()
      .replace(/^#+/, '')
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '')
    if (!slug || slug.length < 2) {
      throw new Error('Channel name must be at least 2 characters.')
    }
    const rooms = this.listRooms()
    const existing = rooms.find((r) => r.id === slug || r.slug === slug)
    if (existing) return existing
    const newRoom = {
      id: slug,
      slug,
      name: `#${slug}`,
      topic: sanitizeText(topic || `Live community channel #${slug}`, 120),
      eventId: null,
      isAutoEvent: false,
    }
    writeJson(STORAGE_KEYS.rooms, [...rooms, newRoom])
    pushMutation('create_room', { room: newRoom }, me)
    notifyChange()
    return newRoom
  },

  listRoomMessages(roomId) {
    ensureSeeded()
    const msgs = readJson(STORAGE_KEYS.roomMessages, SEED_ROOM_MESSAGES)
    const blocked = this.getBlockedUsers()
    return msgs
      .filter((m) => m.room_id === roomId && !blocked.includes(m.author_username))
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  },

  sendRoomMessage(roomId, body, replyToId = null) {
    ensureSeeded()
    const me = this.getCurrentUsername()
    if (!me) throw new Error('Create a profile to chat in rooms.')
    const clean = sanitizeText(body, 1500)
    if (!clean) throw new Error('Message cannot be empty.')
    const piiErr = containsPhoneOrPrivateAddress(clean)
    if (piiErr) throw new Error(piiErr)

    const msg = {
      id: `rmsg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      room_id: roomId,
      author_username: me,
      body: clean,
      reply_to_id: replyToId,
      reactions: {},
      created_at: new Date().toISOString(),
    }
    const msgs = readJson(STORAGE_KEYS.roomMessages, SEED_ROOM_MESSAGES)
    writeJson(STORAGE_KEYS.roomMessages, [...msgs, msg])
    this.markRoomRead(roomId)

    // Notify @mentioned users
    const mentionNotifs = []
    const mentions = new Set((clean.match(/@([a-zA-Z0-9_]+)/g) || []).map((m) => m.slice(1).toLowerCase()))
    mentions.forEach((uname) => {
      if (uname && uname !== me && this.getProfile(uname)) {
        mentionNotifs.push(
          this.addNotification(
            {
              recipient_username: uname,
              type: 'mention',
              title: `@${me} mentioned you in #${roomId}`,
              body: clean.slice(0, 120),
              target_id: roomId,
            },
            { skipRemote: true }
          )
        )
      }
    })

    pushMutation('send_room_message', { message: msg, notifications: mentionNotifs }, me)
    notifyChange()
    return msg
  },

  toggleReaction(msgId, emoji) {
    ensureSeeded()
    const me = this.getCurrentUsername()
    if (!me) return
    const msgs = readJson(STORAGE_KEYS.roomMessages, SEED_ROOM_MESSAGES)
    const idx = msgs.findIndex((m) => m.id === msgId)
    if (idx === -1) return
    const reactions = { ...(msgs[idx].reactions || {}) }
    const users = reactions[emoji] || []
    if (users.includes(me)) {
      const next = users.filter((u) => u !== me)
      if (next.length === 0) delete reactions[emoji]
      else reactions[emoji] = next
    } else {
      reactions[emoji] = [...users, me]
    }
    msgs[idx].reactions = reactions
    writeJson(STORAGE_KEYS.roomMessages, msgs)
    pushMutation('toggle_reaction', { msgId, emoji }, me)
    notifyChange()
  },

  markRoomRead(roomId) {
    const key = getScopedUserKey(STORAGE_KEYS.roomReadAt)
    const readMap = readJson(key, {})
    readMap[roomId] = new Date().toISOString()
    writeJson(key, readMap)
  },

  getRoomUnreadCounts() {
    ensureSeeded()
    const rooms = this.listRooms()
    const msgs = readJson(STORAGE_KEYS.roomMessages, SEED_ROOM_MESSAGES)
    const readMap = readJson(getScopedUserKey(STORAGE_KEYS.roomReadAt), {})
    const me = this.getCurrentUsername()
    const counts = {}
    rooms.forEach((r) => {
      const lastRead = readMap[r.id] ? new Date(readMap[r.id]).getTime() : 0
      counts[r.id] = msgs.filter(
        (m) => m.room_id === r.id && m.author_username !== me && new Date(m.created_at).getTime() > lastRead
      ).length
    })
    return counts
  },

  // ------------------------------------------------------------------
  // Direct Messages (WhatsApp-style)
  // ------------------------------------------------------------------
  listDmThreads() {
    ensureSeeded()
    const me = this.getCurrentUsername()
    if (!me) return []
    const blocked = this.getBlockedUsers()
    const threads = readJson(STORAGE_KEYS.dmThreads, SEED_DM_THREADS)
    const msgs = readJson(STORAGE_KEYS.dmMessages, SEED_DM_MESSAGES)
    return threads
      .filter((t) => t.participants.includes(me))
      .filter((t) => {
        const other = t.participants.find((u) => u !== me)
        return other && !blocked.includes(other)
      })
      .map((t) => {
        const otherUsername = t.participants.find((u) => u !== me)
        const unreadCount = msgs.filter(
          (m) => m.thread_id === t.id && m.recipient_username === me && !m.read
        ).length
        return {
          ...t,
          otherUsername,
          otherProfile: this.getProfile(otherUsername),
          unreadCount,
        }
      })
      .sort((a, b) => new Date(b.last_message_at) - new Date(a.last_message_at))
  },

  openDmThread(otherUsername) {
    ensureSeeded()
    const me = this.getCurrentUsername()
    const other = sanitizeUsername(otherUsername)
    if (!me) throw new Error('Create your profile first to send messages.')
    if (!other || other === me) throw new Error('Invalid recipient.')

    const threads = readJson(STORAGE_KEYS.dmThreads, SEED_DM_THREADS)
    let thread = threads.find(
      (t) => t.participants.includes(me) && t.participants.includes(other)
    )
    if (!thread) {
      const pair = [me, other].sort()
      thread = {
        id: `dm-${pair[0]}-${pair[1]}`,
        participants: pair,
        last_message: '',
        last_message_at: new Date().toISOString(),
      }
      writeJson(STORAGE_KEYS.dmThreads, [thread, ...threads])
      pushMutation('open_dm_thread', { thread }, me)
      notifyChange()
    }
    return thread
  },

  listDmMessages(threadId) {
    ensureSeeded()
    const msgs = readJson(STORAGE_KEYS.dmMessages, SEED_DM_MESSAGES)
    return msgs
      .filter((m) => m.thread_id === threadId)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  },

  sendDmMessage(recipientUsername, body) {
    ensureSeeded()
    const me = this.getCurrentUsername()
    const recipient = sanitizeUsername(recipientUsername)
    if (!me) throw new Error('Create your profile before sending messages.')
    const clean = sanitizeText(body, 1500)
    if (!clean) throw new Error('Message cannot be empty.')

    const thread = this.openDmThread(recipient)
    const msg = {
      id: `dmm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      thread_id: thread.id,
      sender_username: me,
      recipient_username: recipient,
      body: clean,
      read: false,
      created_at: new Date().toISOString(),
    }
    const msgs = readJson(STORAGE_KEYS.dmMessages, SEED_DM_MESSAGES)
    writeJson(STORAGE_KEYS.dmMessages, [...msgs, msg])

    const threads = readJson(STORAGE_KEYS.dmThreads, SEED_DM_THREADS)
    const idx = threads.findIndex((t) => t.id === thread.id)
    let updatedThread = thread
    if (idx >= 0) {
      threads[idx].last_message = clean
      threads[idx].last_message_at = msg.created_at
      updatedThread = threads[idx]
      writeJson(STORAGE_KEYS.dmThreads, threads)
    }

    const dmNotif = this.addNotification(
      {
        recipient_username: recipient,
        type: 'dm',
        title: `New DM from @${me}`,
        body: clean.slice(0, 120),
        target_id: thread.id,
      },
      { skipRemote: true }
    )

    pushMutation('send_dm_message', { thread: updatedThread, message: msg, notification: dmNotif }, me)
    notifyChange()
    return msg
  },

  markThreadRead(threadId) {
    ensureSeeded()
    const me = this.getCurrentUsername()
    if (!me) return
    const msgs = readJson(STORAGE_KEYS.dmMessages, SEED_DM_MESSAGES)
    let changed = false
    msgs.forEach((m) => {
      if (m.thread_id === threadId && m.recipient_username === me && !m.read) {
        m.read = true
        changed = true
      }
    })
    if (changed) {
      writeJson(STORAGE_KEYS.dmMessages, msgs)
      pushMutation('mark_dm_read', { threadId }, me)
      notifyChange()
    }
  },

  getDmUnreadCount() {
    ensureSeeded()
    const me = this.getCurrentUsername()
    if (!me) return 0
    const msgs = readJson(STORAGE_KEYS.dmMessages, SEED_DM_MESSAGES)
    return msgs.filter((m) => m.recipient_username === me && !m.read).length
  },

  // ------------------------------------------------------------------
  // Notifications
  // ------------------------------------------------------------------
  listNotifications() {
    ensureSeeded()
    const me = this.getCurrentUsername()
    const all = readJson(STORAGE_KEYS.notifications, SEED_NOTIFICATIONS)
    return all
      .filter((n) => !me || n.recipient_username === me)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  },

  addNotification(notif, { skipRemote = false } = {}) {
    ensureSeeded()
    const all = readJson(STORAGE_KEYS.notifications, SEED_NOTIFICATIONS)
    const entry = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recipient_username: notif.recipient_username,
      type: notif.type || 'info',
      title: sanitizeText(notif.title, 160),
      body: sanitizeText(notif.body, 400),
      target_id: notif.target_id || null,
      read: false,
      created_at: new Date().toISOString(),
    }
    writeJson(STORAGE_KEYS.notifications, [entry, ...all].slice(0, 120))
    if (!skipRemote) {
      pushMutation('add_notification', { notification: entry }, getTabScopedUsername())
    }
    notifyChange()
    return entry
  },

  markNotificationRead(id) {
    ensureSeeded()
    const all = readJson(STORAGE_KEYS.notifications, SEED_NOTIFICATIONS)
    const idx = all.findIndex((n) => n.id === id)
    if (idx >= 0) {
      all[idx].read = true
      writeJson(STORAGE_KEYS.notifications, all)
      pushMutation('mark_notification_read', { notifId: id }, getTabScopedUsername())
      notifyChange()
    }
  },

  markAllNotificationsRead() {
    ensureSeeded()
    const me = this.getCurrentUsername()
    const all = readJson(STORAGE_KEYS.notifications, SEED_NOTIFICATIONS)
    all.forEach((n) => {
      if (!me || n.recipient_username === me) n.read = true
    })
    writeJson(STORAGE_KEYS.notifications, all)
    pushMutation('mark_all_notifications_read', {}, me)
    notifyChange()
  },

  getUnreadNotificationCount() {
    return this.listNotifications().filter((n) => !n.read).length
  },
}
