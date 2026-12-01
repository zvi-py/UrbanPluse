import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, Calendar as CalIcon } from 'lucide-react'

export default function EventsCalendarView({ events = [], onSelectEvent }) {
  const [mode, setMode] = useState('month') // 'month' | 'week'
  const [cursorDate, setCursorDate] = useState(() => new Date())

  const toDateKey = (d) => {
    const dt = new Date(d)
    if (Number.isNaN(dt.getTime())) return ''
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
  }

  const eventsByDay = events.reduce((acc, ev) => {
    const key = toDateKey(ev.start_datetime)
    if (!acc[key]) acc[key] = []
    acc[key].push(ev)
    return acc
  }, {})

  const shiftPeriod = (dir) => {
    const next = new Date(cursorDate)
    if (mode === 'month') next.setMonth(next.getMonth() + dir)
    else next.setDate(next.getDate() + dir * 7)
    setCursorDate(next)
  }

  // Build Month cells (Sunday..Saturday)
  const buildMonthCells = () => {
    const year = cursorDate.getFullYear()
    const month = cursorDate.getMonth()
    const firstDay = new Date(year, month, 1)
    const startOffset = firstDay.getDay()
    const gridStart = new Date(year, month, 1 - startOffset)
    const cells = []
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart)
      d.setDate(gridStart.getDate() + i)
      cells.push({
        date: d,
        inMonth: d.getMonth() === month,
        key: toDateKey(d),
      })
    }
    return cells
  }

  // Build Week cells (7 days starting Sunday)
  const buildWeekCells = () => {
    const start = new Date(cursorDate)
    start.setDate(cursorDate.getDate() - cursorDate.getDay())
    const cells = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      cells.push({
        date: d,
        inMonth: true,
        key: toDateKey(d),
      })
    }
    return cells
  }

  const cells = mode === 'month' ? buildMonthCells() : buildWeekCells()
  const todayKey = toDateKey(new Date())
  const headerLabel =
    mode === 'month'
      ? cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : `Week of ${cells[0].date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Calendar Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={() => shiftPeriod(-1)}
            aria-label="Previous period"
            style={{ width: '30px', height: '30px', borderRadius: '50%', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <ChevronLeft size={15} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', minWidth: '170px', justifyContent: 'center' }}>
            <CalIcon size={15} color="var(--accent)" />
            <span>{headerLabel}</span>
          </div>
          <button
            type="button"
            onClick={() => shiftPeriod(1)}
            aria-label="Next period"
            style={{ width: '30px', height: '30px', borderRadius: '50%', border: '1px solid var(--border-hairline)', backgroundColor: 'var(--bg-surface-raised)', color: 'var(--text-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          {['month', 'week'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              style={{
                padding: '5px 14px',
                borderRadius: 'var(--radius-pill)',
                border: mode === m ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                backgroundColor: mode === m ? 'var(--accent-light)' : 'transparent',
                color: mode === m ? 'var(--accent)' : 'var(--text-secondary)',
                fontSize: '11.5px',
                fontWeight: 700,
                textTransform: 'capitalize',
                cursor: 'pointer',
              }}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Day Header Row */}
      <div style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: '620px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', marginBottom: '6px' }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-dim)', textAlign: 'center' }}>
                {d}
              </div>
            ))}
          </div>

          {/* Grid Cells */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px' }}>
            {cells.map((cell) => {
              const dayEvents = eventsByDay[cell.key] || []
              const isToday = cell.key === todayKey
              return (
                <div
                  key={cell.key}
                  style={{
                    minHeight: mode === 'month' ? '94px' : '220px',
                    padding: '6px',
                    borderRadius: '10px',
                    border: isToday ? '1.5px solid var(--accent)' : '1px solid var(--border-hairline)',
                    backgroundColor: cell.inMonth ? 'var(--bg-surface-raised)' : 'var(--bg-surface)',
                    opacity: cell.inMonth ? 1 : 0.45,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: isToday ? 800 : 600, color: isToday ? 'var(--accent)' : 'var(--text-secondary)' }}>
                    {cell.date.getDate()}
                  </div>

                  {dayEvents.slice(0, mode === 'month' ? 3 : 8).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onSelectEvent && onSelectEvent(ev)}
                      style={{
                        textAlign: 'left',
                        width: '100%',
                        padding: '3px 6px',
                        borderRadius: '6px',
                        border: '1px solid var(--agent-events-border)',
                        backgroundColor: 'var(--agent-events-bg)',
                        color: 'var(--agent-events)',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {ev.title}
                    </button>
                  ))}
                  {mode === 'month' && dayEvents.length > 3 && (
                    <span style={{ fontSize: '10px', color: 'var(--text-dim)', fontWeight: 600 }}>
                      +{dayEvents.length - 3} more
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
