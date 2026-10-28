import { useEffect, useId, useRef, useState } from 'react'
import { Clock } from 'lucide-react'

// Times are stored as display strings ("6:00 PM"), like the rest of the event.
export const parseTime = (s) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(s ?? '').trim())
  if (!m) return null
  const h = Number(m[1]), min = Number(m[2])
  if (h < 1 || h > 12 || min > 59) return null
  return { h, m: min, ap: m[3].toUpperCase() }
}

const formatTime = ({ h, m, ap }) => `${h}:${String(m).padStart(2, '0')} ${ap}`

const SIZE = 208
const R = 80

// Position on the dial for step i of 12 (0 = top), as left/top in px.
const dialPos = (i) => {
  const a = (i / 12) * 2 * Math.PI - Math.PI / 2
  return { left: SIZE / 2 + R * Math.cos(a), top: SIZE / 2 + R * Math.sin(a) }
}

function Hand({ deg, length, width }) {
  return (
    <div
      aria-hidden="true"
      className="absolute rounded-full"
      style={{
        left: SIZE / 2 - width / 2,
        top: SIZE / 2 - length,
        width,
        height: length,
        background: 'var(--brand-primary)',
        transformOrigin: '50% 100%',
        transform: `rotate(${deg}deg)`,
        transition: 'transform 200ms ease',
      }}
    />
  )
}

export default function AnalogTimePicker({ label, value, onChange, placeholder = 'Pick a time' }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('hour')
  const wrapRef = useRef(null)
  const triggerRef = useRef(null)

  const parsed = parseTime(value)
  const t = parsed ?? { h: 12, m: 0, ap: 'PM' }

  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const set = (patch) => onChange(formatTime({ ...t, ...patch }))

  const pick = (i) => {
    if (mode === 'hour') {
      set({ h: i === 0 ? 12 : i })
      setMode('minute')
    } else {
      set({ m: i * 5 })
    }
  }

  const close = () => { setOpen(false); triggerRef.current?.focus() }

  const hourDeg = ((t.h % 12) + t.m / 60) * 30
  const minuteDeg = t.m * 6
  const selected = mode === 'hour' ? t.h % 12 : Math.round(t.m / 5) % 12

  return (
    <div ref={wrapRef} className="relative flex flex-col gap-xs">
      <label htmlFor={id} className="text-label-sm text-text-primary font-medium">{label}</label>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => { setMode('hour'); setOpen(o => !o) }}
        className="w-full rounded-corner-md px-md py-sm text-label-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-brand-primary"
        style={{ background: 'var(--surface-bg)', border: '1px solid var(--border-primary)' }}
      >
        <span className={parsed ? 'text-text-primary' : 'text-text-tertiary'}>
          {parsed ? formatTime(parsed) : placeholder}
        </span>
        <Clock size={14} className="text-text-tertiary" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`${label}: choose ${mode === 'hour' ? 'hour' : 'minutes'}`}
          className="absolute rounded-corner-lg p-lg flex flex-col items-center gap-md shadow-lg"
          style={{ zIndex: 20, top: '100%', left: 0, marginTop: 4, background: 'var(--surface-bg)', border: '1px solid var(--border-primary)' }}
        >
          <div className="flex items-center gap-sm text-label text-text-primary">
            <button
              type="button"
              onClick={() => setMode('hour')}
              aria-pressed={mode === 'hour'}
              className={`px-xs rounded-corner-sm ${mode === 'hour' ? 'text-brand-primary font-bold' : ''}`}
            >
              {t.h}
            </button>
            :
            <button
              type="button"
              onClick={() => setMode('minute')}
              aria-pressed={mode === 'minute'}
              className={`px-xs rounded-corner-sm ${mode === 'minute' ? 'text-brand-primary font-bold' : ''}`}
            >
              {String(t.m).padStart(2, '0')}
            </button>
            <div className="flex ml-sm rounded-corner-md overflow-hidden" style={{ border: '1px solid var(--border-primary)' }}>
              {['AM', 'PM'].map(ap => (
                <button
                  key={ap}
                  type="button"
                  aria-pressed={t.ap === ap}
                  onClick={() => set({ ap })}
                  className="px-sm py-xs text-label-sm"
                  style={t.ap === ap ? { background: 'var(--brand-primary)', color: '#fff' } : undefined}
                >
                  {ap}
                </button>
              ))}
            </div>
          </div>

          {/* Analog dial: click an hour, then the minutes. */}
          <div
            className="relative rounded-full"
            style={{ width: SIZE, height: SIZE, background: 'var(--bg-faint, rgba(127,127,127,0.08))', border: '1px solid var(--border-primary)' }}
          >
            <Hand deg={hourDeg} length={48} width={4} />
            <Hand deg={minuteDeg} length={70} width={2} />
            <div
              aria-hidden="true"
              className="absolute rounded-full"
              style={{ left: SIZE / 2 - 5, top: SIZE / 2 - 5, width: 10, height: 10, background: 'var(--brand-primary)' }}
            />
            {Array.from({ length: 12 }, (_, i) => {
              const { left, top } = dialPos(i)
              const text = mode === 'hour' ? String(i === 0 ? 12 : i) : String(i * 5).padStart(2, '0')
              const isSel = parsed && i === selected
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => pick(i)}
                  aria-label={mode === 'hour' ? `${text} o'clock` : `${text} minutes`}
                  aria-pressed={Boolean(isSel)}
                  className="absolute rounded-full text-label-sm flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-brand-primary"
                  style={{
                    width: 32, height: 32, left: left - 16, top: top - 16,
                    background: isSel ? 'var(--brand-primary)' : 'transparent',
                    color: isSel ? '#fff' : 'var(--text-primary)',
                  }}
                >
                  {text}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={close}
            className="self-end text-label-sm text-brand-primary hover:underline px-sm py-xs"
          >
            Done
          </button>
        </div>
      )}
    </div>
  )
}
