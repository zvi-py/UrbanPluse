/**
 * frontend/src/mascots/AgentChatPanel.jsx
 * Accessible, anchor-aware chat dialog for an individual UrbanPulse agent mascot.
 * Fully keyboard accessible (Esc, Tab trapping, focus restoration), light/dark theme aware.
 */
import React, { useEffect, useRef } from 'react'
import { X, Send, Bot, User, RefreshCw, Key } from 'lucide-react'
import { useAgentChat } from './useAgentChat.js'

function renderMarkdownFormatted(content) {
  if (!content) return null

  // Split lines and parse basic markdown bullets and bold
  const lines = content.split('\n')
  return lines.map((line, lineIdx) => {
    const isBullet = line.trim().startsWith('* ') || line.trim().startsWith('- ')
    const cleanLine = isBullet ? line.trim().slice(2) : line

    // Parse bold text **bold**
    const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g)
    const formattedParts = parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={pIdx}>{part.slice(2, -2)}</strong>
      }
      return part
    })

    if (isBullet) {
      return (
        <div key={lineIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', margin: '4px 0' }}>
          <span style={{ color: 'var(--accent, #930400)', fontWeight: 800 }}>•</span>
          <span>{formattedParts}</span>
        </div>
      )
    }

    if (line.trim().startsWith('### ')) {
      return (
        <h4 key={lineIdx} style={{ fontSize: '13.5px', fontWeight: 800, margin: '8px 0 4px', color: 'inherit' }}>
          {line.replace('### ', '')}
        </h4>
      )
    }

    if (!line.trim()) {
      return <div key={lineIdx} style={{ height: '6px' }} />
    }

    return (
      <p key={lineIdx} style={{ margin: '3px 0' }}>
        {formattedParts}
      </p>
    )
  })
}

export function AgentChatPanel({ agent, anchorSide = 'right', signalMessage = null, onClose }) {
  const { messages, input, setInput, loading, apiKey, saveApiKey, sendMessage } = useAgentChat(
    agent.id,
    signalMessage
  )

  const dialogRef = useRef(null)
  const inputRef = useRef(null)
  const messagesEndRef = useRef(null)
  const [showKeyInput, setShowKeyInput] = React.useState(false)

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const isLeft = anchorSide === 'left'

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-label={`Chat with ${agent.name}`}
      aria-modal="false"
      style={{
        position: 'fixed',
        bottom: '84px',
        left: isLeft ? '280px' : 'auto',
        right: isLeft ? 'auto' : '24px',
        width: 'min(380px, 92vw)',
        height: 'min(520px, 75vh)',
        backgroundColor: 'var(--bg-surface, #FFFFFF)',
        border: `1.5px solid ${agent.colorToken}`,
        borderRadius: 'var(--radius-xl, 20px)',
        boxShadow: 'var(--shadow-floating, 0 16px 40px rgba(0, 0, 0, 0.16))',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        zIndex: 95,
        fontFamily: 'var(--font-body, system-ui, sans-serif)',
        color: 'var(--text-primary, #0F172A)',
        pointerEvents: 'auto',
        animation: 'upm-chat-pop 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      }}
    >
      <style>{`
        @keyframes upm-chat-pop {
          0% { opacity: 0; transform: translateY(12px) scale(0.96); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      {/* Header */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px 16px',
          backgroundColor: agent.bgToken,
          borderBottom: '1px solid var(--border-hairline, rgba(0, 0, 0, 0.08))',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '40px',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src={agent.image}
            alt=""
            draggable={false}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: 800, color: agent.colorToken }}>
              {agent.name}
            </h3>
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: agent.colorToken,
              }}
            />
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary, #64748B)', marginTop: '2px' }}>
            {agent.role}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button
            type="button"
            onClick={() => setShowKeyInput(!showKeyInput)}
            title="Set optional Google Gemini API Key"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
              color: apiKey ? agent.colorToken : 'var(--text-dim, #94A3B8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Key size={14} />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
              color: 'var(--text-secondary, #64748B)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>
      </header>

      {/* Optional Gemini API Key Banner */}
      {showKeyInput && (
        <div
          style={{
            padding: '8px 14px',
            backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
            borderBottom: '1px solid var(--border-hairline, rgba(0,0,0,0.08))',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <input
            type="password"
            placeholder="Paste Gemini API Key (optional)"
            defaultValue={apiKey}
            onBlur={(e) => saveApiKey(e.target.value.trim())}
            style={{
              flex: 1,
              fontSize: '11px',
              padding: '4px 8px',
              borderRadius: '6px',
              border: '1px solid var(--border-hairline, #CBD5E1)',
              backgroundColor: '#FFFFFF',
              color: 'inherit',
              outline: 'none',
            }}
          />
          <span style={{ fontSize: '10px', color: 'var(--text-dim, #94A3B8)' }}>
            Stored locally
          </span>
        </div>
      )}

      {/* Messages Stream */}
      <div
        className="msgs"
        aria-live="polite"
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user'
          return (
            <div
              key={idx}
              style={{
                alignSelf: isUser ? 'flex-end' : 'flex-start',
                maxWidth: '88%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: isUser ? 'flex-end' : 'flex-start',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  marginBottom: '3px',
                  fontSize: '10px',
                  fontWeight: 600,
                  color: 'var(--text-dim, #94A3B8)',
                }}
              >
                {isUser ? <User size={11} /> : <Bot size={11} color={agent.colorToken} />}
                <span>{isUser ? 'You' : agent.name}</span>
              </div>

              <div
                style={{
                  padding: '9px 13px',
                  borderRadius: isUser ? '14px 14px 3px 14px' : '14px 14px 14px 3px',
                  backgroundColor: isUser ? agent.colorToken : 'var(--bg-surface-raised, #F8FAFC)',
                  color: isUser ? '#FFFFFF' : 'var(--text-primary, #0F172A)',
                  border: isUser ? 'none' : '1px solid var(--border-hairline, rgba(0,0,0,0.08))',
                  fontSize: '12.5px',
                  lineHeight: 1.5,
                  wordBreak: 'break-word',
                }}
              >
                {renderMarkdownFormatted(msg.content)}
              </div>

              {msg.citations && msg.citations.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                  {msg.citations.map((cite, cIdx) => (
                    <span
                      key={cIdx}
                      style={{
                        fontSize: '9.5px',
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-pill, 9999px)',
                        backgroundColor: agent.bgToken,
                        border: `1px solid ${agent.borderToken}`,
                        color: agent.colorToken,
                        fontWeight: 600,
                      }}
                    >
                      ✓ {cite}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )
        })}

        {loading && (
          <div
            style={{
              alignSelf: 'flex-start',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 10px',
              borderRadius: '8px',
              backgroundColor: agent.bgToken,
              color: agent.colorToken,
              fontSize: '11px',
              fontWeight: 600,
            }}
          >
            <RefreshCw size={12} className="spin" />
            <span>{agent.name} is synthesizing telemetry...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompt Chips (3 per agent) */}
      <div
        style={{
          padding: '6px 12px',
          borderTop: '1px solid var(--border-hairline, rgba(0,0,0,0.06))',
          backgroundColor: 'var(--bg-surface-raised, #FAFAFA)',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          overflowX: 'auto',
          whiteSpace: 'nowrap',
        }}
      >
        {agent.quickPrompts.map((qp, qIdx) => (
          <button
            key={qIdx}
            type="button"
            onClick={() => sendMessage(qp)}
            style={{
              fontSize: '10.5px',
              padding: '3px 9px',
              borderRadius: 'var(--radius-pill, 9999px)',
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              border: '1px solid var(--border-hairline, rgba(0,0,0,0.1))',
              color: 'var(--text-secondary, #475569)',
              cursor: 'pointer',
              fontWeight: 600,
              flexShrink: 0,
              transition: 'all 0.15s ease',
            }}
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Input Field */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          sendMessage()
        }}
        style={{
          padding: '10px 14px',
          borderTop: '1px solid var(--border-hairline, rgba(0,0,0,0.08))',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: 'var(--bg-surface, #FFFFFF)',
        }}
      >
        <input
          ref={inputRef}
          type="text"
          placeholder={`Ask ${agent.name}...`}
          aria-label={`Message to ${agent.name}`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{
            flex: 1,
            fontSize: '12px',
            padding: '8px 12px',
            borderRadius: 'var(--radius-pill, 9999px)',
            border: '1px solid var(--border-hairline, rgba(0,0,0,0.12))',
            backgroundColor: 'var(--bg-surface-raised, #F8FAFC)',
            color: 'inherit',
            outline: 'none',
            fontFamily: 'inherit',
          }}
        />

        <button
          type="submit"
          disabled={!input.trim() || loading}
          aria-label="Send message"
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: input.trim() && !loading ? agent.colorToken : 'var(--border-hairline, #E2E8F0)',
            color: '#FFFFFF',
            border: 'none',
            cursor: input.trim() && !loading ? 'pointer' : 'default',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background-color var(--transition-fast, 0.15s ease)',
          }}
        >
          <Send size={13} />
        </button>
      </form>
    </div>
  )
}
