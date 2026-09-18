import { useEffect, useRef, useState, useCallback } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { Html5Qrcode } from 'html5-qrcode'
import { api } from '../../../services/api.js'
import { subscribe } from '../../../services/storage.js'
import { useToast } from '../../../context/ToastContext.jsx'
import './WorkspaceCheckin.css'

// ── Web Audio feedback ────────────────────────────────────────────────────────
function playTone(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const gain = ctx.createGain()
    gain.connect(ctx.destination)
    if (type === 'success') {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = 1000
      gain.gain.setValueAtTime(0.2, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
      osc.connect(gain)
      osc.start(); osc.stop(ctx.currentTime + 0.3)
    } else {
      [400, 300].forEach((f, i) => {
        const osc = ctx.createOscillator()
        osc.type = 'sine'
        osc.frequency.value = f
        const g2 = ctx.createGain()
        g2.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.15)
        g2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.15)
        osc.connect(g2); g2.connect(ctx.destination)
        osc.start(ctx.currentTime + i * 0.15)
        osc.stop(ctx.currentTime + i * 0.15 + 0.15)
      })
    }
  } catch {}
}

// ── Animated counter ─────────────────────────────────────────────────────────
function useAnimatedCount(target, reducedMotion) {
  const [displayed, setDisplayed] = useState(target)
  const prevRef = useRef(target)

  useEffect(() => {
    if (reducedMotion || target === prevRef.current) { setDisplayed(target); prevRef.current = target; return }
    const from = prevRef.current
    prevRef.current = target
    const duration = 400
    const start = performance.now()
    function tick(now) {
      const progress = Math.min((now - start) / duration, 1)
      setDisplayed(Math.round(from + (target - from) * progress))
      if (progress < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [target, reducedMotion])

  return displayed
}

// ── Scan result card ──────────────────────────────────────────────────────────
const RESULT_VARIANTS = {
  valid:            { cls: 'result--valid',    icon: '✓', title: 'Checked in' },
  already_checked:  { cls: 'result--warning',  icon: '⏱', title: 'Already checked in' },
  wrong_event:      { cls: 'result--error',    icon: '⚠', title: 'Wrong event' },
  cancelled:        { cls: 'result--error',    icon: '✕', title: 'Cancelled registration' },
  not_found:        { cls: 'result--error',    icon: '?', title: 'Not found' },
}

function ResultCard({ result, onUndo }) {
  if (!result) return null
  const v = RESULT_VARIANTS[result.type] || RESULT_VARIANTS.not_found
  return (
    <div className={`result-card ${v.cls}`} role="status" aria-live="assertive">
      <div className="result-card__icon">{v.icon}</div>
      <div className="result-card__body">
        <span className="result-card__title">{v.title}</span>
        {result.name && <span className="result-card__name">{result.name}</span>}
        {result.email && <span className="result-card__meta">{result.email}</span>}
        {result.code && <code className="result-card__code">{result.code}</code>}
        {result.message && <span className="result-card__msg">{result.message}</span>}
        {result.type === 'valid' && onUndo && (
          <button className="result-card__undo" onClick={onUndo}>Undo</button>
        )}
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function WorkspaceCheckin() {
  const { id } = useParams()
  const { event } = useOutletContext()
  const { toast } = useToast()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // scanner state
  const [camState, setCamState] = useState('idle') // idle | scanning | paused | denied | no-camera
  const [cameras, setCameras]   = useState([])
  const [selectedCam, setSelectedCam] = useState(null)
  const [camError, setCamError] = useState(null)
  const scannerRef = useRef(null)
  const scannerElId = 'ci-qr-scanner'
  const lastCodeRef = useRef(null)
  const lastCodeTimerRef = useRef(null)

  // manual entry
  const [manualCode, setManualCode] = useState('')
  const [manualLoading, setManualLoading] = useState(false)

  // result
  const [result, setResult] = useState(null)
  const lastCheckinIdRef = useRef(null)

  // live feed
  const [feed, setFeed] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [muted, setMuted] = useState(false)

  function loadAnalytics() {
    api.analytics.event(id).then((res) => { if (!res.error) setAnalytics(res.data) })
  }

  function loadFeed() {
    api.checkins.listByEvent(id).then((res) => {
      if (!res.error) {
        // enrich with registration data
        api.registrations.listByEvent(id, { limit: 1000 }).then((rRes) => {
          if (!rRes.error) {
            const regMap = Object.fromEntries(rRes.data.map((r) => [r.id, r]))
            const enriched = res.data.slice(0, 25).map((c) => ({
              ...c,
              attendee: regMap[c.registrationId]?.attendee,
            }))
            setFeed(enriched)
          }
        })
      }
    })
  }

  useEffect(() => {
    loadAnalytics()
    loadFeed()
    return subscribe(() => { loadAnalytics(); loadFeed() })
  }, [id])

  // stop scanner on unmount
  useEffect(() => {
    return () => { stopScanner() }
  }, [])

  async function startScanner() {
    try {
      const devices = await Html5Qrcode.getCameras()
      if (!devices || devices.length === 0) { setCamState('no-camera'); setCamError('No camera found.'); return }
      setCameras(devices)
      // prefer back camera on mobile
      const back = devices.find((d) => /back|rear|environment/i.test(d.label)) || devices[devices.length - 1]
      const camId = selectedCam || back.id
      setSelectedCam(camId)

      const scanner = new Html5Qrcode(scannerElId)
      scannerRef.current = scanner

      await scanner.start(
        camId,
        { fps: 10, qrbox: { width: 220, height: 220 }, aspectRatio: 4/3 },
        (decodedText) => onScanSuccess(decodedText),
        () => {},
      )
      setCamState('scanning')
    } catch (e) {
      const msg = e?.message || String(e)
      if (/permission|denied/i.test(msg)) setCamState('denied')
      else { setCamState('no-camera'); setCamError(msg) }
    }
  }

  async function stopScanner() {
    if (scannerRef.current) {
      try { await scannerRef.current.stop() } catch {}
      try { scannerRef.current.clear() } catch {}
      scannerRef.current = null
    }
    setCamState('idle')
  }

  async function pauseScanner() {
    try { scannerRef.current?.pause() } catch {}
    setCamState('paused')
  }

  async function resumeScanner() {
    try { scannerRef.current?.resume() } catch {}
    setCamState('scanning')
  }

  const onScanSuccess = useCallback(async (code) => {
    // duplicate-scan guard — 3 seconds
    if (lastCodeRef.current === code) return
    lastCodeRef.current = code
    clearTimeout(lastCodeTimerRef.current)
    lastCodeTimerRef.current = setTimeout(() => { lastCodeRef.current = null }, 3000)

    await processCode(code)
  }, [id, muted])

  async function processCode(code) {
    const res = await api.checkins.scan({ eventId: id, code })
    handleResult(res, code)
  }

  function handleResult(res, code) {
    if (res.error) {
      const errCode = res.error.code
      let type = 'not_found'
      if (errCode === 'ALREADY_CHECKED_IN') type = 'already_checked'
      else if (errCode === 'VALIDATION_ERROR') type = 'cancelled'
      else if (errCode === 'NOT_FOUND' && res.error.message?.includes('ticket is for')) type = 'wrong_event'

      if (!muted) playTone('failure')
      setResult({ type, message: res.error.message, code, name: res.error.field?.registration?.attendee?.fullName })
    } else {
      const reg = res.data.registration
      const chk = res.data.checkin
      if (!muted) playTone('success')
      lastCheckinIdRef.current = chk.id
      setResult({
        type: 'valid',
        name: reg.attendee.fullName,
        email: reg.attendee.email,
        code: reg.ticketCode,
      })
      loadAnalytics()
      loadFeed()
    }
  }

  async function handleUndo() {
    if (!lastCheckinIdRef.current) return
    const res = await api.checkins.undo(lastCheckinIdRef.current)
    if (res.error) toast({ message: res.error.message, variant: 'error' })
    else {
      toast({ message: 'Check-in undone.' })
      setResult(null)
      lastCheckinIdRef.current = null
      loadAnalytics()
      loadFeed()
    }
  }

  async function handleManual(e) {
    e.preventDefault()
    if (!manualCode.trim()) return
    setManualLoading(true)
    const res = await api.checkins.scan({ eventId: id, code: manualCode.trim() })
    setManualLoading(false)
    handleResult(res, manualCode.trim())
    setManualCode('')
  }

  const displayedCheckin = useAnimatedCount(analytics?.checkedInCount ?? 0, reducedMotion)
  const totalReg = analytics?.registeredCount ?? 0
  const cap = analytics?.capacity ?? event?.capacity ?? 0
  const rate = analytics?.checkInRate ?? 0

  return (
    <div className="ci">
      {/* two-column layout */}
      <div className="ci-grid">
        {/* LEFT — scanner */}
        <div className="ci-scanner-col">
          {/* result card */}
          {result && <ResultCard result={result} onUndo={result.type === 'valid' ? handleUndo : null} />}

          {/* camera select */}
          {cameras.length > 1 && (
            <div className="ci-cam-select-wrap">
              <label className="ci-cam-label" htmlFor="cam-select">Camera</label>
              <select
                id="cam-select"
                className="inp"
                value={selectedCam || ''}
                onChange={(e) => { setSelectedCam(e.target.value); if (camState === 'scanning') { stopScanner().then(startScanner) } }}
              >
                {cameras.map((c) => <option key={c.id} value={c.id}>{c.label || c.id}</option>)}
              </select>
            </div>
          )}

          {/* camera states */}
          {camState === 'idle' && (
            <div className="ci-cam-panel ci-cam-panel--prompt">
              <div className="ci-cam-icon" aria-hidden="true">📷</div>
              <p className="ci-cam-prompt-text">Camera access needed to scan tickets</p>
              <button className="btn btn--primary" onClick={startScanner}>Start scanning</button>
            </div>
          )}

          {camState === 'denied' && (
            <div className="ci-cam-panel ci-cam-panel--error">
              <p className="ci-cam-error-title">Camera access denied</p>
              <p className="ci-cam-error-body">Allow camera access in the browser address bar and try again. Manual entry still works below.</p>
            </div>
          )}

          {camState === 'no-camera' && (
            <div className="ci-cam-panel ci-cam-panel--error">
              <p className="ci-cam-error-title">Camera not available</p>
              <p className="ci-cam-error-body">{camError || 'No camera found.'}</p>
              <button className="btn btn--ghost" onClick={startScanner}>Try again</button>
            </div>
          )}

          {/* scanner viewport */}
          <div className={`ci-viewport-wrap${camState === 'idle' || camState === 'denied' || camState === 'no-camera' ? ' ci-viewport-wrap--hidden' : ''}`}>
            <div className="ci-viewport">
              <div id={scannerElId} className="ci-video-container" />
              {/* scanning overlay */}
              <div className="ci-overlay">
                <div className="ci-corner ci-corner--tl" />
                <div className="ci-corner ci-corner--tr" />
                <div className="ci-corner ci-corner--bl" />
                <div className="ci-corner ci-corner--br" />
                {!reducedMotion && camState === 'scanning' && (
                  <div className="ci-scan-line" />
                )}
              </div>
              {camState === 'paused' && (
                <div className="ci-paused-overlay">PAUSED</div>
              )}
            </div>

            {/* camera controls */}
            <div className="ci-cam-controls">
              {camState === 'scanning' && (
                <button className="btn btn--ghost btn--sm" onClick={pauseScanner}>Pause</button>
              )}
              {camState === 'paused' && (
                <button className="btn btn--ghost btn--sm" onClick={resumeScanner}>Resume</button>
              )}
              {(camState === 'scanning' || camState === 'paused') && (
                <button className="btn btn--ghost btn--sm" onClick={stopScanner}>Stop</button>
              )}
              <button
                className={`ci-mute-btn btn btn--ghost btn--sm${muted ? ' ci-mute-btn--muted' : ''}`}
                onClick={() => setMuted((m) => !m)}
                role="switch"
                aria-checked={!muted}
                aria-label={muted ? 'Unmute scan sounds' : 'Mute scan sounds'}
              >
                {muted ? '🔇 Muted' : '🔊 Sound on'}
              </button>
            </div>
          </div>

          {/* manual entry */}
          <div className="ci-manual">
            <form onSubmit={handleManual} className="ci-manual-form">
              <label htmlFor="ci-manual-input" className="ci-manual-label">Enter ticket code</label>
              <div className="ci-manual-row">
                <input
                  id="ci-manual-input"
                  className="inp"
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="TKT-001"
                  autoComplete="off"
                  aria-label="Ticket code for manual check-in"
                />
                <button type="submit" className="btn btn--primary" disabled={manualLoading || !manualCode.trim()}>
                  {manualLoading ? '…' : 'Check in'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* RIGHT — live progress */}
        <div className="ci-progress-col">
          {/* large counter */}
          <div className="ci-counter">
            <div className="ci-counter__nums">
              <span className="ci-counter__in">{displayedCheckin}</span>
              <span className="ci-counter__sep"> / </span>
              <span className="ci-counter__total">{totalReg}</span>
            </div>
            <span className="ci-counter__label">checked in</span>
          </div>

          {/* progress bar */}
          <div className="ci-progress">
            <div className="ci-progress__track">
              <div className="ci-progress__fill" style={{ width: `${rate}%` }} />
            </div>
            <span className="ci-progress__pct">{rate}%</span>
          </div>

          {/* live feed */}
          <div className="ci-feed-header">
            <h3 className="ci-feed-title">Recent check-ins</h3>
            <Link
              to={`/dashboard/events/${id}/attendees`}
              className="btn btn--quiet btn--sm"
            >
              View all →
            </Link>
          </div>

          <div className="ci-feed" aria-live="polite" aria-label="Live check-in feed">
            {feed.length === 0 ? (
              <p className="ci-feed-empty">Scans will appear here</p>
            ) : (
              feed.map((c) => (
                <div key={c.id} className="ci-feed-row">
                  <div className="ci-feed-avatar">
                    {c.attendee?.fullName?.[0] ?? '?'}
                  </div>
                  <div className="ci-feed-info">
                    <span className="ci-feed-name">{c.attendee?.fullName ?? 'Unknown'}</span>
                    <span className="ci-feed-time">{new Date(c.scannedAt).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}</span>
                  </div>
                  <span className="ci-feed-method">{c.method === 'qr' ? 'QR' : 'Manual'}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
