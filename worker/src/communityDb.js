// D1 persistent relational + versioned state manager for Belagavi Community & Agents

const SHARED_LIST_KEYS = [
  'profiles',
  'follows',
  'posts',
  'comments',
  'likes',
  'events',
  'eventSubmissions',
  'reports',
  'rooms',
  'roomMessages',
  'dmThreads',
  'dmMessages',
  'notifications',
]

const PRESENCE_TTL_SEC = 45

export function emptyState() {
  return {
    profiles: [],
    follows: [],
    posts: [],
    comments: [],
    likes: [],
    events: [],
    eventSubmissions: [],
    reports: [],
    rooms: [],
    roomMessages: [],
    dmThreads: [],
    dmMessages: [],
    notifications: [],
    postRateLimits: {},
  }
}

function dedupByKey(arr, keyFn) {
  const seen = new Set()
  const out = []
  for (const item of arr || []) {
    const k = keyFn(item)
    if (!k || seen.has(k)) continue
    seen.add(k)
    out.push(item)
  }
  return out
}

function normalizeState(raw) {
  const s = emptyState()
  if (raw && typeof raw === 'object') {
    for (const k of SHARED_LIST_KEYS) {
      if (Array.isArray(raw[k])) s[k] = raw[k]
    }
    s.profiles = dedupByKey(s.profiles, (p) => String(p?.username || '').toLowerCase())
    s.follows = dedupByKey(
      (s.follows || [])
        .filter((f) => f?.follower && f?.following && String(f.follower).toLowerCase() !== String(f.following).toLowerCase())
        .map((f) => ({
          follower: String(f.follower).trim().toLowerCase(),
          following: String(f.following).trim().toLowerCase(),
        })),
      (f) => `${f.follower}::${f.following}`
    )
    s.posts = dedupByKey(s.posts, (p) => p?.id)
    s.comments = dedupByKey(s.comments, (c) => c?.id)
    s.rooms = dedupByKey(s.rooms, (r) => r?.id)
    s.roomMessages = dedupByKey(s.roomMessages, (m) => m?.id)
    s.events = dedupByKey(s.events, (e) => e?.id)
    if (raw.postRateLimits && typeof raw.postRateLimits === 'object') {
      s.postRateLimits = raw.postRateLimits
    }
  }
  return s
}

export async function getOnlineUsers(db) {
  const cutoff = Date.now() / 1000 - PRESENCE_TTL_SEC
  try {
    await db.prepare('DELETE FROM presence WHERE last_seen < ?').bind(cutoff).run()
    const { results } = await db.prepare('SELECT username FROM presence ORDER BY username ASC').all()
    return (results || []).map((r) => r.username)
  } catch {
    return []
  }
}

export async function touchPresence(db, username, online = true) {
  const clean = String(username || '').trim().toLowerCase()
  if (!clean) return getOnlineUsers(db)
  if (online) {
    await db
      .prepare('INSERT INTO presence (username, last_seen) VALUES (?, ?) ON CONFLICT(username) DO UPDATE SET last_seen = excluded.last_seen')
      .bind(clean, Date.now() / 1000)
      .run()
  } else {
    await db.prepare('DELETE FROM presence WHERE username = ?').bind(clean).run()
  }
  return getOnlineUsers(db)
}

export async function loadCommunityDb(db, sinceVersion = null) {
  const row = await db.prepare('SELECT version, updated_at, state_json FROM community_state WHERE id = 1').first()
  const online_users = await getOnlineUsers(db)

  if (!row || Number(row.version) === 0) {
    return {
      ok: true,
      version: 0,
      unchanged: false,
      online_users,
      updated_at: new Date().toISOString(),
      state: emptyState(),
    }
  }

  const version = Number(row.version)
  if (sinceVersion !== null && Number(sinceVersion) === version && version > 0) {
    return {
      ok: true,
      version,
      unchanged: true,
      online_users,
      updated_at: row.updated_at,
    }
  }

  let parsed = emptyState()
  try {
    parsed = normalizeState(JSON.parse(row.state_json))
  } catch {}

  return {
    ok: true,
    version,
    unchanged: false,
    online_users,
    updated_at: row.updated_at,
    state: parsed,
  }
}

async function syncRelationalTables(db, state, op = null, payload = null) {
  const nowIso = new Date().toISOString()
  try {
    if (!op) {
      // Initial seed bulk sync
      const stmts = []
      for (const p of state.profiles.slice(0, 100)) {
        if (!p?.username) continue
        stmts.push(
          db
            .prepare(
              'INSERT INTO profiles (username, name, college, branch, year, headline, bio, avatar_url, data_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(username) DO UPDATE SET name=excluded.name, college=excluded.college, branch=excluded.branch, year=excluded.year, headline=excluded.headline, bio=excluded.bio, avatar_url=excluded.avatar_url, data_json=excluded.data_json, updated_at=excluded.updated_at'
            )
            .bind(
              String(p.username).toLowerCase(),
              p.name || p.username,
              p.college || '',
              p.branch || '',
              p.year || '',
              p.headline || '',
              p.bio || '',
              p.avatarUrl || '',
              JSON.stringify(p),
              nowIso
            )
        )
      }
      for (const post of state.posts.slice(0, 100)) {
        if (!post?.id) continue
        stmts.push(
          db
            .prepare(
              'INSERT OR IGNORE INTO posts (id, author_username, type, title, area, body, created_at, data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            )
            .bind(
              post.id,
              post.author_username || post.authorUsername || '',
              post.type || 'general',
              post.title || '',
              post.area || '',
              post.body || post.description || '',
              post.created_at || nowIso,
              JSON.stringify(post)
            )
        )
      }
      for (const rm of state.roomMessages.slice(-80)) {
        if (!rm?.id) continue
        stmts.push(
          db
            .prepare(
              'INSERT OR IGNORE INTO room_messages (id, room_id, sender_username, body, created_at, data_json) VALUES (?, ?, ?, ?, ?, ?)'
            )
            .bind(rm.id, rm.room_id || 'general', rm.sender_username || '', rm.body || '', rm.created_at || nowIso, JSON.stringify(rm))
        )
      }
      if (stmts.length > 0) await db.batch(stmts)
      return
    }

    if (op === 'create_profile' || op === 'update_profile') {
      const oldName = String(payload?.username || '').trim().toLowerCase()
      const targetName =
        op === 'create_profile'
          ? String(payload?.profile?.username || '').toLowerCase()
          : String(payload?.nextUsername || payload?.patch?.username || oldName).trim().toLowerCase()
      if (op === 'update_profile' && oldName && targetName && oldName !== targetName) {
        await db.batch([
          db.prepare('DELETE FROM profiles WHERE lower(username) = ?').bind(oldName),
          db.prepare('UPDATE posts SET author_username = ? WHERE lower(author_username) = ?').bind(targetName, oldName),
          db.prepare('UPDATE room_messages SET sender_username = ? WHERE lower(sender_username) = ?').bind(targetName, oldName),
          db.prepare('UPDATE dm_messages SET sender_username = ? WHERE lower(sender_username) = ?').bind(targetName, oldName),
          db.prepare('UPDATE dm_messages SET recipient_username = ? WHERE lower(recipient_username) = ?').bind(targetName, oldName),
          db.prepare('DELETE FROM presence WHERE lower(username) = ?').bind(oldName),
        ])
      }
      const p = state.profiles.find((pr) => String(pr.username || '').toLowerCase() === targetName)
      if (p) {
        await db
          .prepare(
            'INSERT INTO profiles (username, name, college, branch, year, headline, bio, avatar_url, data_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(username) DO UPDATE SET name=excluded.name, college=excluded.college, branch=excluded.branch, year=excluded.year, headline=excluded.headline, bio=excluded.bio, avatar_url=excluded.avatar_url, data_json=excluded.data_json, updated_at=excluded.updated_at'
          )
          .bind(
            String(p.username).toLowerCase(),
            p.name || p.username,
            p.college || '',
            p.branch || '',
            p.year || '',
            p.headline || '',
            p.bio || '',
            p.avatarUrl || '',
            JSON.stringify(p),
            nowIso
          )
          .run()
      }
    } else if (op === 'delete_profile') {
      const target = String(payload?.username || '').trim().toLowerCase()
      if (target) {
        await db.batch([
          db.prepare('DELETE FROM profiles WHERE lower(username) = ?').bind(target),
          db.prepare('DELETE FROM posts WHERE lower(author_username) = ?').bind(target),
          db.prepare('DELETE FROM room_messages WHERE lower(sender_username) = ?').bind(target),
          db.prepare('DELETE FROM dm_messages WHERE lower(sender_username) = ? OR lower(recipient_username) = ?').bind(target, target),
          db.prepare('DELETE FROM presence WHERE lower(username) = ?').bind(target),
        ])
      }
    } else if (op === 'create_post' || op === 'update_post') {
      const pid = op === 'create_post' ? payload?.post?.id : payload?.postId
      const post = state.posts.find((x) => x.id === pid)
      if (post) {
        await db
          .prepare(
            'INSERT INTO posts (id, author_username, type, title, area, body, created_at, data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET title=excluded.title, area=excluded.area, body=excluded.body, data_json=excluded.data_json'
          )
          .bind(
            post.id,
            post.author_username || post.authorUsername || '',
            post.type || 'general',
            post.title || '',
            post.area || '',
            post.body || post.description || '',
            post.created_at || nowIso,
            JSON.stringify(post)
          )
          .run()
      }
    } else if (op === 'send_room_message') {
      const msg = payload?.message
      if (msg?.id) {
        const sender = msg.author_username || msg.sender_username || ''
        await db
          .prepare(
            'INSERT OR IGNORE INTO room_messages (id, room_id, sender_username, body, created_at, data_json) VALUES (?, ?, ?, ?, ?, ?)'
          )
          .bind(msg.id, msg.room_id || 'general', sender, msg.body || '', msg.created_at || nowIso, JSON.stringify(msg))
          .run()
      }
    } else if (op === 'send_dm_message') {
      const msg = payload?.message
      if (msg?.id) {
        await db
          .prepare(
            'INSERT OR IGNORE INTO dm_messages (id, thread_id, sender_username, recipient_username, body, created_at, data_json) VALUES (?, ?, ?, ?, ?, ?, ?)'
          )
          .bind(
            msg.id,
            msg.thread_id || '',
            msg.sender_username || '',
            msg.recipient_username || '',
            msg.body || '',
            msg.created_at || nowIso,
            JSON.stringify(msg)
          )
          .run()
      }
    }
  } catch {
    // Non-fatal mirror write
  }
}

const DEFAULT_ROOMS = [
  { id: 'general', slug: 'general', name: '#general', topic: 'Campus life, introductions & everyday city chat', eventId: null, isAutoEvent: false },
  { id: 'hackathons', slug: 'hackathons', name: '#hackathons', topic: 'Find teammates, share Unstop/Devfolio links & prep', eventId: null, isAutoEvent: false },
  { id: 'study-groups', slug: 'study-groups', name: '#study-groups', topic: 'Quiet libraries, cafes & exam circles', eventId: null, isAutoEvent: false },
  { id: 'weekend-hangouts', slug: 'weekend-hangouts', name: '#weekend-hangouts', topic: 'Coffee walks, run clubs & weekend meetups', eventId: null, isAutoEvent: false },
]

export async function seedCommunityDb(db, incomingState) {
  const existing = await db.prepare('SELECT version, updated_at, state_json FROM community_state WHERE id = 1').first()
  if (existing && Number(existing.version) > 0) {
    const online_users = await getOnlineUsers(db)
    const curState = normalizeState(JSON.parse(existing.state_json))
    let changed = false
    if (!curState.rooms || curState.rooms.length === 0) {
      curState.rooms = incomingState?.rooms?.length ? incomingState.rooms : DEFAULT_ROOMS
      changed = true
    }
    if (changed) {
      const nextV = Number(existing.version) + 1
      await db
        .prepare('UPDATE community_state SET version=?, updated_at=?, state_json=? WHERE id=1')
        .bind(nextV, new Date().toISOString(), JSON.stringify(curState))
        .run()
      return { ok: true, version: nextV, online_users, state: curState }
    }
    return {
      ok: true,
      version: Number(existing.version),
      online_users,
      state: curState,
    }
  }

  const state = normalizeState(incomingState)
  const nowIso = new Date().toISOString()
  await db
    .prepare('INSERT INTO community_state (id, version, updated_at, state_json) VALUES (1, 1, ?, ?) ON CONFLICT(id) DO UPDATE SET version=excluded.version, updated_at=excluded.updated_at, state_json=excluded.state_json')
    .bind(nowIso, JSON.stringify(state))
    .run()

  await syncRelationalTables(db, state, null, null)
  const online_users = await getOnlineUsers(db)
  return { ok: true, version: 1, online_users, state }
}

function appendNotification(state, notif) {
  if (!notif || typeof notif !== 'object') return
  const notifs = state.notifications
  if (notif.id && notifs.some((n) => n.id === notif.id)) return
  notifs.unshift(notif)
  if (notifs.length > 250) notifs.length = 250
}

function applyMutation(state, op, rawActor, payload = {}) {
  const actor = String(rawActor || '').trim().toLowerCase()
  const nowIso = new Date().toISOString()

  if (op === 'create_profile') {
    const profile = { ...(payload.profile || {}) }
    const uname = String(profile.username || '').trim().toLowerCase()
    if (!uname) return { ok: false, error: 'Missing username' }
    if (!state.rooms || state.rooms.length === 0) {
      state.rooms = [...DEFAULT_ROOMS]
    }
    const existingIdx = state.profiles.findIndex((p) => String(p.username || '').toLowerCase() === uname)
    if (existingIdx >= 0) {
      // If an idempotent auto-sync re-submits the existing profile, keep existing record cleanly
      if (payload.idempotentSync) {
        return { ok: true, profile: state.profiles[existingIdx] }
      }
      return { ok: false, error: `@${uname} is already taken.` }
    }
    profile.username = uname
    state.profiles.push(profile)
    return { ok: true, profile }
  }

  if (op === 'update_profile') {
    const uname = String(payload.username || actor).trim().toLowerCase()
    const patch = { ...(payload.patch || {}) }
    const idx = state.profiles.findIndex((p) => String(p.username || '').toLowerCase() === uname)
    if (idx < 0) return { ok: false, error: 'Profile not found' }

    const rawNext = payload.nextUsername !== undefined ? payload.nextUsername : patch.username
    let nextUsername = uname
    if (rawNext !== undefined) {
      const cleaned = String(rawNext)
        .trim()
        .toLowerCase()
        .replace(/^@+/, '')
        .replace(/[^a-z0-9_.]/g, '')
        .replace(/^\.+|\.+$/g, '')
        .replace(/\.{2,}/g, '.')
        .slice(0, 24)
      if (cleaned.length < 3) return { ok: false, error: 'Username must be at least 3 characters (letters, numbers, _ or .).' }
      if (cleaned !== uname && state.profiles.some((p, i) => i !== idx && String(p.username || '').toLowerCase() === cleaned)) {
        return { ok: false, error: `@${cleaned} is already taken.` }
      }
      nextUsername = cleaned
    }

    const updated = { ...state.profiles[idx], ...patch, username: nextUsername }
    state.profiles[idx] = updated

    if (nextUsername !== uname) {
      const matches = (v) => String(v || '').trim().toLowerCase() === uname
      state.follows = (state.follows || []).map((f) => ({
        follower: matches(f.follower) ? nextUsername : f.follower,
        following: matches(f.following) ? nextUsername : f.following,
      }))
      state.posts = (state.posts || []).map((p) =>
        matches(p.author_username) ? { ...p, author_username: nextUsername } : p
      )
      state.comments = (state.comments || []).map((c) =>
        matches(c.author_username) ? { ...c, author_username: nextUsername } : c
      )
      state.likes = (state.likes || []).map((l) =>
        matches(l.username) ? { ...l, username: nextUsername } : l
      )
      state.roomMessages = (state.roomMessages || []).map((m) =>
        matches(m.author_username || m.sender_username)
          ? { ...m, author_username: nextUsername, sender_username: nextUsername }
          : m
      )
      state.dmThreads = (state.dmThreads || []).map((t) => ({
        ...t,
        participants: (t.participants || []).map((u) => (matches(u) ? nextUsername : u)),
      }))
      state.dmMessages = (state.dmMessages || []).map((m) => ({
        ...m,
        sender_username: matches(m.sender_username) ? nextUsername : m.sender_username,
        recipient_username: matches(m.recipient_username) ? nextUsername : m.recipient_username,
      }))
      state.notifications = (state.notifications || []).map((n) => ({
        ...n,
        recipient_username: matches(n.recipient_username) ? nextUsername : n.recipient_username,
        target_id: matches(n.target_id) ? nextUsername : n.target_id,
      }))
    }

    return { ok: true, profile: updated, oldUsername: uname, newUsername: nextUsername }
  }

  if (op === 'delete_profile') {
    const uname = String(payload.username || actor).trim().toLowerCase()
    if (!uname) return { ok: false, error: 'Missing username' }
    state.profiles = state.profiles.filter((p) => String(p.username || '').toLowerCase() !== uname)
    state.follows = state.follows.filter(
      (f) => String(f.follower || '').toLowerCase() !== uname && String(f.following || '').toLowerCase() !== uname
    )
    const removedPostIds = new Set(
      state.posts.filter((p) => String(p.author_username || '').toLowerCase() === uname).map((p) => p.id)
    )
    state.posts = state.posts.filter((p) => String(p.author_username || '').toLowerCase() !== uname)
    state.comments = state.comments.filter(
      (c) => String(c.author_username || '').toLowerCase() !== uname && !removedPostIds.has(c.post_id)
    )
    state.likes = state.likes.filter(
      (l) => String(l.username || '').toLowerCase() !== uname && !removedPostIds.has(l.post_id)
    )
    state.roomMessages = state.roomMessages.filter(
      (m) => String(m.author_username || m.sender_username || '').toLowerCase() !== uname
    )
    const removedThreadIds = new Set(
      state.dmThreads
        .filter((t) => (t.participants || []).some((u) => String(u || '').toLowerCase() === uname))
        .map((t) => t.id)
    )
    state.dmThreads = state.dmThreads.filter((t) => !removedThreadIds.has(t.id))
    state.dmMessages = state.dmMessages.filter(
      (m) =>
        !removedThreadIds.has(m.thread_id) &&
        String(m.sender_username || '').toLowerCase() !== uname &&
        String(m.recipient_username || '').toLowerCase() !== uname
    )
    state.notifications = state.notifications.filter(
      (n) => String(n.recipient_username || '').toLowerCase() !== uname
    )
    return { ok: true, deleted: uname }
  }

  if (op === 'create_room') {
    const room = { ...(payload.room || {}) }
    const slug = String(room.slug || room.name || '')
      .toLowerCase()
      .replace(/^#+/, '')
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 28)
    if (!slug) return { ok: false, error: 'Channel name required' }
    if (!state.rooms || state.rooms.length === 0) state.rooms = [...DEFAULT_ROOMS]
    if (state.rooms.some((r) => r.id === slug || r.slug === slug)) {
      return { ok: true, room: state.rooms.find((r) => r.id === slug || r.slug === slug) }
    }
    const created = {
      id: room.id || slug,
      slug,
      name: `#${slug}`,
      topic: String(room.topic || `Live channel #${slug}`).slice(0, 120),
      eventId: room.eventId || null,
      isAutoEvent: Boolean(room.isAutoEvent),
    }
    state.rooms.push(created)
    return { ok: true, room: created }
  }

  if (op === 'toggle_follow') {
    const cleanActor = String(actor || '').trim().toLowerCase()
    const target = String(payload.target || '').trim().toLowerCase()
    if (!cleanActor || !target || cleanActor === target) return { ok: false, error: 'Invalid follow target' }
    state.follows = (state.follows || []).map((f) => ({
      follower: String(f?.follower || '').trim().toLowerCase(),
      following: String(f?.following || '').trim().toLowerCase(),
    }))
    const exists = state.follows.some((f) => f.follower === cleanActor && f.following === target)
    const desired = typeof payload.follow === 'boolean' ? payload.follow : !exists
    if (desired) {
      if (!exists) {
        state.follows.push({ follower: cleanActor, following: target })
        appendNotification(state, payload.notification)
      }
    } else {
      state.follows = state.follows.filter((f) => !(f.follower === cleanActor && f.following === target))
    }
    return { ok: true, following: desired }
  }

  if (op === 'create_post') {
    const post = { ...(payload.post || {}) }
    if (!post.id) return { ok: false, error: 'Missing post id' }
    if (!state.posts.some((p) => p.id === post.id)) state.posts.unshift(post)
    const dayKey = `${actor}_${nowIso.slice(0, 10)}`
    state.postRateLimits[dayKey] = Number(state.postRateLimits[dayKey] || 0) + 1
    return { ok: true, post }
  }

  if (op === 'update_post') {
    const idx = state.posts.findIndex(
      (p) => p.id === payload.postId && (!actor || String(p.author_username || '').toLowerCase() === actor)
    )
    if (idx < 0) return { ok: false, error: 'Post not found' }
    const cur = state.posts[idx]
    const updated = { ...cur, ...(payload.patch || {}), id: cur.id, author_username: cur.author_username }
    state.posts[idx] = updated
    return { ok: true, post: updated }
  }

  if (op === 'toggle_like') {
    const postId = payload.postId
    if (!actor || !postId) return { ok: false, error: 'Missing actor or postId' }
    const idx = state.likes.findIndex((lk) => lk.post_id === postId && lk.username === actor)
    let liked = false
    if (idx >= 0) {
      state.likes.splice(idx, 1)
    } else {
      state.likes.push({ post_id: postId, username: actor })
      liked = true
    }
    return { ok: true, liked }
  }

  if (op === 'add_comment') {
    const comment = { ...(payload.comment || {}) }
    if (!comment.id || !comment.post_id) return { ok: false, error: 'Invalid comment' }
    if (!state.comments.some((c) => c.id === comment.id)) state.comments.push(comment)
    appendNotification(state, payload.notification)
    return { ok: true, comment }
  }

  if (op === 'toggle_interested_event') {
    const ev = state.events.find((e) => e.id === payload.eventId)
    if (!ev) return { ok: false, error: 'Event not found' }
    const users = Array.isArray(ev.interested_users) ? [...ev.interested_users] : []
    if (users.includes(actor)) {
      ev.interested_users = users.filter((u) => u !== actor)
      return { ok: true, interested: false }
    }
    users.push(actor)
    ev.interested_users = users
    return { ok: true, interested: true }
  }

  if (op === 'publish_event') {
    const ev = { ...(payload.event || {}) }
    if (!ev.id) ev.id = `EV-${Date.now()}`
    ev.status = 'approved'
    if (!state.events.some((e) => e.id === ev.id)) {
      state.events.unshift(ev)
    }
    return { ok: true, event: ev }
  }

  if (op === 'attach_event_post_url') {
    const eventId = String(payload.eventId || '').trim()
    const postUrl = String(payload.postUrl || '').trim()
    if (!eventId || !postUrl) return { ok: false, error: 'Missing eventId or postUrl' }
    let idx = state.events.findIndex((e) => e.id === eventId || e.event_id === eventId)
    if (idx === -1 && payload.snapshot && typeof payload.snapshot === 'object') {
      state.events.unshift({
        ...payload.snapshot,
        id: eventId,
        status: 'approved',
        interested_users: Array.isArray(payload.snapshot.interested_users) ? payload.snapshot.interested_users : [],
      })
      idx = 0
    }
    if (idx >= 0) {
      state.events[idx] = { ...state.events[idx], post_url: postUrl, link: postUrl }
      return { ok: true, event: state.events[idx] }
    }
    return { ok: false, error: 'Event not found' }
  }

  if (op === 'submit_event') {
    const sub = { ...(payload.submission || {}) }
    if (!sub.id) return { ok: false, error: 'Missing submission id' }
    if (!state.eventSubmissions.some((s) => s.id === sub.id)) state.eventSubmissions.unshift(sub)
    if (payload.approvedEvent && typeof payload.approvedEvent === 'object') {
      if (!state.events.some((e) => e.id === payload.approvedEvent.id)) {
        state.events.unshift(payload.approvedEvent)
      }
    }
    return { ok: true, submission: sub }
  }

  if (op === 'review_submission') {
    const idx = state.eventSubmissions.findIndex((s) => s.id === payload.subId)
    if (idx < 0) return { ok: false, error: 'Submission not found' }
    const decision = payload.decision === 'approved' ? 'approved' : 'rejected'
    state.eventSubmissions[idx] = {
      ...state.eventSubmissions[idx],
      status: decision,
      reviewed_by: actor,
      reviewed_at: nowIso,
    }
    if (decision === 'approved' && payload.approvedEvent && typeof payload.approvedEvent === 'object') {
      if (!state.events.some((e) => e.id === payload.approvedEvent.id)) {
        state.events.push(payload.approvedEvent)
      }
    }
    appendNotification(state, payload.notification)
    return { ok: true, submission: state.eventSubmissions[idx] }
  }

  if (op === 'create_report') {
    const rep = { ...(payload.report || {}) }
    if (!rep.id) return { ok: false, error: 'Missing report id' }
    if (!state.reports.some((r) => r.id === rep.id)) state.reports.unshift(rep)
    return { ok: true, report: rep }
  }

  if (op === 'resolve_report') {
    const rep = state.reports.find((r) => r.id === payload.reportId)
    if (!rep) return { ok: false, error: 'Report not found' }
    rep.status = 'resolved'
    rep.resolved_by = actor
    return { ok: true, report: rep }
  }

  if (op === 'send_room_message') {
    const msg = { ...(payload.message || {}) }
    if (!msg.id || !msg.room_id) return { ok: false, error: 'Invalid room message' }
    if (!state.roomMessages.some((m) => m.id === msg.id)) state.roomMessages.push(msg)
    for (const n of payload.notifications || []) appendNotification(state, n)
    return { ok: true, message: msg }
  }

  if (op === 'toggle_reaction') {
    const msg = state.roomMessages.find((m) => m.id === payload.msgId)
    const emoji = String(payload.emoji || '')
    if (!actor || !msg || !emoji) return { ok: false, error: 'Invalid reaction' }
    const reactions = { ...(msg.reactions || {}) }
    const users = Array.isArray(reactions[emoji]) ? [...reactions[emoji]] : []
    if (users.includes(actor)) {
      const next = users.filter((u) => u !== actor)
      if (next.length) reactions[emoji] = next
      else delete reactions[emoji]
    } else {
      users.push(actor)
      reactions[emoji] = users
    }
    msg.reactions = reactions
    return { ok: true, reactions }
  }

  if (op === 'open_dm_thread') {
    const thread = { ...(payload.thread || {}) }
    const parts = (thread.participants || []).map((u) => String(u).trim().toLowerCase()).filter(Boolean).sort()
    if (parts.length !== 2) return { ok: false, error: 'Invalid DM participants' }
    const existing = state.dmThreads.find(
      (t) => JSON.stringify([...(t.participants || [])].sort()) === JSON.stringify(parts)
    )
    if (existing) return { ok: true, thread: existing }
    thread.participants = parts
    state.dmThreads.unshift(thread)
    return { ok: true, thread }
  }

  if (op === 'send_dm_message') {
    const msg = { ...(payload.message || {}) }
    const threadInfo = { ...(payload.thread || {}) }
    if (!msg.id || !msg.thread_id) return { ok: false, error: 'Invalid DM message' }
    const parts = (threadInfo.participants || [msg.sender_username, msg.recipient_username])
      .map((u) => String(u || '').trim().toLowerCase())
      .filter(Boolean)
      .sort()
    const tIdx = state.dmThreads.findIndex(
      (t) => t.id === msg.thread_id || JSON.stringify([...(t.participants || [])].sort()) === JSON.stringify(parts)
    )
    if (tIdx >= 0) {
      state.dmThreads[tIdx].last_message = msg.body || ''
      state.dmThreads[tIdx].last_message_at = msg.created_at || nowIso
      msg.thread_id = state.dmThreads[tIdx].id
    } else {
      state.dmThreads.unshift({
        id: msg.thread_id,
        participants: parts,
        last_message: msg.body || '',
        last_message_at: msg.created_at || nowIso,
      })
    }
    if (!state.dmMessages.some((m) => m.id === msg.id)) state.dmMessages.push(msg)
    appendNotification(state, payload.notification)
    return { ok: true, message: msg }
  }

  if (op === 'mark_dm_read') {
    let changed = false
    for (const m of state.dmMessages) {
      if (m.thread_id === payload.threadId && String(m.recipient_username || '').toLowerCase() === actor && !m.read) {
        m.read = true
        changed = true
      }
    }
    return { ok: true, changed }
  }

  if (op === 'add_notification') {
    const notif = { ...(payload.notification || {}) }
    if (!notif.id) return { ok: false, error: 'Missing notification id' }
    appendNotification(state, notif)
    return { ok: true, notification: notif }
  }

  if (op === 'mark_notification_read') {
    const n = state.notifications.find((item) => item.id === payload.notifId)
    if (n) n.read = true
    return { ok: true }
  }

  if (op === 'mark_all_notifications_read') {
    for (const n of state.notifications) {
      if (!actor || String(n.recipient_username || '').toLowerCase() === actor) n.read = true
    }
    return { ok: true }
  }

  return { ok: false, error: `Unknown operation: ${op}` }
}

export async function mutateCommunityDb(db, op, actor, payload) {
  let result = null
  let nextVersion = 0
  let state = emptyState()

  for (let attempt = 0; attempt < 15; attempt++) {
    const row = await db.prepare('SELECT version, state_json FROM community_state WHERE id = 1').first()
    const curVersion = row ? Number(row.version) : 0
    state = emptyState()
    if (row?.state_json) {
      try {
        state = normalizeState(JSON.parse(row.state_json))
      } catch {}
    }

    result = applyMutation(state, op, actor, payload)
    if (!result.ok) {
      const online_users = await getOnlineUsers(db)
      return { ok: false, error: result.error, version: curVersion, online_users, state }
    }

    nextVersion = curVersion + 1
    const nowIso = new Date().toISOString()
    if (!row) {
      const ins = await db
        .prepare(
          'INSERT INTO community_state (id, version, updated_at, state_json) VALUES (1, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET version=excluded.version, updated_at=excluded.updated_at, state_json=excluded.state_json WHERE community_state.version = 0'
        )
        .bind(nextVersion, nowIso, JSON.stringify(state))
        .run()
      if ((ins.meta?.changes || 0) > 0) break
    } else {
      const upd = await db
        .prepare('UPDATE community_state SET version = ?, updated_at = ?, state_json = ? WHERE id = 1 AND version = ?')
        .bind(nextVersion, nowIso, JSON.stringify(state), curVersion)
        .run()
      if ((upd.meta?.changes || 0) > 0) break
    }
  }

  if (actor && op !== 'delete_profile') {
    const activePresenceUser =
      op === 'update_profile' && result?.newUsername ? result.newUsername : String(actor).trim().toLowerCase()
    await db
      .prepare('INSERT INTO presence (username, last_seen) VALUES (?, ?) ON CONFLICT(username) DO UPDATE SET last_seen=excluded.last_seen')
      .bind(activePresenceUser, Date.now() / 1000)
      .run()
  }

  await syncRelationalTables(db, state, op, payload)
  const online_users = await getOnlineUsers(db)

  return {
    ok: true,
    result,
    version: nextVersion,
    online_users,
    state,
  }
}
