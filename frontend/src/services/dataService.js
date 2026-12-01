/**
 * frontend/src/services/dataService.js
 * Single unified community + events data interface used by all UI components.
 * Defaults to zero-setup localStorage store; uses Supabase automatically when configured.
 */
import { localStore } from './localStore.js'
import { isSupabaseEnabled, supabaseStore } from './supabaseStore.js'

export const dataService = isSupabaseEnabled ? supabaseStore : localStore
export const storageBackend = isSupabaseEnabled ? 'supabase' : 'localStorage'
