/**
 * frontend/src/mascots/useAgentChat.js
 * Per-agent chat management hook for UrbanPulse mascots.
 * Connects directly to POST /gemini/chat with persona grounding and conversation history.
 */
import { useState, useEffect, useCallback, useRef } from 'react'
import { MASCOTS } from './mascotConfig.js'
import { API_BASE } from '../utils/apiConfig.js'
import { callBrowserGeminiOrFallback } from '../utils/belagaviResponder.js'

const STORAGE_KEY = 'urbanpulse_gemini_key'

export function useAgentChat(agentId, signalMessage = null) {
  const cfg = MASCOTS[agentId] || MASCOTS.traffic

  const [messages, setMessages] = useState(() => {
    const initialText = signalMessage
      ? `⚡ **Live Telemetry Alert:** ${signalMessage}\n\n${cfg.greet}`
      : cfg.greet
    return [{ role: 'assistant', content: initialText }]
  })

  // When signalMessage changes on open, prep initial greeting
  const initialSignalAppliedRef = useRef(false)
  useEffect(() => {
    if (signalMessage && !initialSignalAppliedRef.current) {
      initialSignalAppliedRef.current = true
      setMessages([
        {
          role: 'assistant',
          content: `⚡ **Live Telemetry Alert:** ${signalMessage}\n\n${cfg.greet}`,
        },
      ])
    }
  }, [signalMessage, cfg.greet])

  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [apiKey, setApiKey] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || ''
    } catch {
      return ''
    }
  })

  const saveApiKey = useCallback((key) => {
    setApiKey(key)
    try {
      localStorage.setItem(STORAGE_KEY, key)
    } catch {}
  }, [])

  const sendMessage = useCallback(
    async (overrideText) => {
      const textToSend = (overrideText !== undefined ? overrideText : input).trim()
      if (!textToSend || loading) return

      setInput('')
      setError(null)

      const userTurn = { role: 'user', content: textToSend }
      setMessages((prev) => [...prev, userTurn])
      setLoading(true)

      try {
        const historyTurns = [...messages, userTurn].slice(-10)
        const res = await fetch(`${API_BASE}/gemini/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(apiKey ? { 'x-gemini-key': apiKey } : {}),
          },
          body: JSON.stringify({
            message: textToSend,
            agent: agentId,
            history: historyTurns,
            api_key: apiKey || undefined,
          }),
        })

        if (!res.ok) {
          throw new Error(`Agent query failed with HTTP ${res.status}`)
        }

        const data = await res.json()
        const botReply = data.response || data.reply || 'No telemetry synthesis received.'
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: botReply,
            citations: data.citations || [cfg.name],
            source: data.source,
          },
        ])
      } catch (err) {
        console.warn('Backend mesh unreachable, using edge Belagavi intelligence:', err)
        const fallback = await callBrowserGeminiOrFallback({
          prompt: textToSend,
          agent: agentId,
          apiKey,
          history: messages,
        })
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: fallback.response,
            citations: fallback.citations || [cfg.name],
            source: fallback.source,
          },
        ])
      } finally {
        setLoading(false)
      }
    },
    [agentId, apiKey, cfg.name, input, loading, messages]
  )

  return {
    messages,
    input,
    setInput,
    loading,
    error,
    apiKey,
    saveApiKey,
    sendMessage,
  }
}
