/**
 * frontend/src/services/supabaseStore.js
 * Optional Supabase implementation, activated ONLY when both VITE_SUPABASE_URL
 * and VITE_SUPABASE_ANON_KEY are configured. Syncs reads/writes to Supabase Postgres
 * while preserving the exact same interface as localStore.
 */
import { createClient } from '@supabase/supabase-js'
import { localStore } from './localStore.js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const isSupabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

let supabaseClient = null
export function getSupabaseClient() {
  if (!isSupabaseEnabled) return null
  if (!supabaseClient) {
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  }
  return supabaseClient
}

async function safePush(table, row) {
  const client = getSupabaseClient()
  if (!client) return
  try {
    await client.from(table).upsert(row)
  } catch (err) {
    console.warn(`Supabase sync (${table}) skipped:`, err?.message || err)
  }
}

export const supabaseStore = {
  ...localStore,
  mode: 'supabase',

  createProfile(payload) {
    const profile = localStore.createProfile(payload)
    safePush('profiles', {
      username: profile.username,
      name: profile.name,
      branch: profile.branch,
      year: profile.year,
      college: profile.college,
      headline: profile.headline,
      bio: profile.bio,
      avatar_url: profile.avatarUrl,
      skills: profile.skills,
      interests: profile.interests,
      open_to_collaborate: profile.openToCollaborate,
      role: profile.role,
    })
    return profile
  },

  createPost(payload) {
    const post = localStore.createPost(payload)
    safePush('posts', post)
    return post
  },

  addComment(postId, body) {
    const comment = localStore.addComment(postId, body)
    safePush('comments', comment)
    return comment
  },

  submitEvent(payload) {
    const sub = localStore.submitEvent(payload)
    safePush('event_submissions', sub)
    return sub
  },

  createReport(payload) {
    const rep = localStore.createReport(payload)
    safePush('reports', rep)
    return rep
  },

  sendRoomMessage(roomId, body, replyToId) {
    const msg = localStore.sendRoomMessage(roomId, body, replyToId)
    safePush('room_messages', msg)
    return msg
  },

  sendDmMessage(recipientUsername, body) {
    const msg = localStore.sendDmMessage(recipientUsername, body)
    safePush('dm_messages', msg)
    return msg
  },
}
