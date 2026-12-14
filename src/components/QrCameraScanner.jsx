import { useEffect, useRef, useState } from 'react'
import { Lock, Camera, CameraOff, ShieldAlert, VideoOff, AlertTriangle, RotateCcw, ScanLine } from 'lucide-react'
import { decodeQrImageData, createBarcodeDetector } from '../utils/qrDecode'

const DECODE_INTERVAL_MS = 120
const MAX_FRAME_WIDTH = 640

const GUIDANCE = {
  insecure: {
    icon: Lock,
    title: 'Camera needs a secure connection',
    body: 'Browsers only allow the camera on HTTPS or localhost. Open the deployed https:// site, or run npm run dev:https for local phone testing. Ticket-code check-in below still works.',
  },
  unsupported: {
    icon: CameraOff,
    title: "This browser can't use the camera",
    body: 'Try a recent version of Chrome, Safari or Firefox. Ticket-code check-in below still works.',
  },
  denied: {
    icon: ShieldAlert,
    title: 'Camera permission denied',
    body: 'Allow camera access for this site in your browser settings, then try again.',
  },
  'no-camera': {
    icon: VideoOff,
    title: 'No camera found',
    body: "This device doesn't have a camera we can use. Use a phone, or enter the ticket code below.",
  },
  busy: {
    icon: CameraOff,
    title: 'Camera is busy',
    body: 'Another app or tab is using the camera. Close it, then try again.',
  },
  error: {
    icon: AlertTriangle,
    title: "Couldn't start the camera",
    body: 'Something went wrong opening the camera. Try again, or enter the ticket code below.',
  },
}

const RETRYABLE = ['denied', 'no-camera', 'busy', 'error']

function statusForError(err) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'denied'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'no-camera'
    case 'NotReadableError':
    case 'AbortError':
      return 'busy'
    default:
      return 'error'
  }
}

// Live camera QR reader. Mount it to start the camera; it stops the stream and
// the frame loop after the first decode and on unmount, so no tracks leak.
export default function QrCameraScanner({ onDetect }) {
  const videoRef = useRef(null)
  const onDetectRef = useRef(onDetect)
  onDetectRef.current = onDetect
  const [status, setStatus] = useState('starting')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    let done = false
    let stream = null
    let rafId = 0
    let detector = null
    let detecting = false
    let lastDecode = 0
    const canvas = document.createElement('canvas')
    let ctx = null

    const stop = () => {
      cancelAnimationFrame(rafId)
      rafId = 0
      stream?.getTracks().forEach(t => t.stop())
      stream = null
      if (videoRef.current) videoRef.current.srcObject = null
    }

    const hit = (text) => {
      if (done || cancelled || !text) return
      done = true
      stop()
      onDetectRef.current?.(text)
    }

    const decodeWithJsQr = (video) => {
      const scale = Math.min(1, MAX_FRAME_WIDTH / video.videoWidth)
      const w = Math.round(video.videoWidth * scale)
      const h = Math.round(video.videoHeight * scale)
      if (!w || !h) return
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
      ctx ??= canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(video, 0, 0, w, h)
      hit(decodeQrImageData(ctx.getImageData(0, 0, w, h)))
    }

    const tick = (ts) => {
      if (done || cancelled) return
      rafId = requestAnimationFrame(tick)
      const video = videoRef.current
      if (!video || video.readyState < 2 || ts - lastDecode < DECODE_INTERVAL_MS) return
      lastDecode = ts
      if (detector) {
        if (detecting) return
        detecting = true
        detector
          .detect(video)
          .then(codes => hit(codes[0]?.rawValue))
          .catch(() => { detector = null })
          .finally(() => { detecting = false })
      } else {
        decodeWithJsQr(video)
      }
    }

    const start = async () => {
      if (!window.isSecureContext) return setStatus('insecure')
      if (!navigator.mediaDevices?.getUserMedia) return setStatus('unsupported')
      setStatus('starting')
      let s
      try {
        s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      } catch (err) {
        if (!cancelled) setStatus(statusForError(err))
        return
      }
      // Resolved after unmount (e.g. StrictMode's double effect): release at once.
      if (cancelled) {
        s.getTracks().forEach(t => t.stop())
        return
      }
      stream = s
      const video = videoRef.current
      if (video) {
        video.srcObject = s
        try { await video.play() } catch { /* autoplay muted; frames still arrive */ }
      }
      detector = await createBarcodeDetector()
      if (cancelled) return
      setStatus('scanning')
      rafId = requestAnimationFrame(tick)
    }

    start()

    return () => {
      cancelled = true
      stop()
    }
  }, [attempt])

  const guidance = GUIDANCE[status]
  const Icon = guidance?.icon

  return (
    <div className="sc-card sc-camera-card">
      <div className="sc-card-head">
        <h2 className="sc-card-title">
          <span className="sc-tile sc-tile-sm"><ScanLine size={16} /></span>
          Camera scanner
        </h2>
        <span className={`sc-live${status === 'scanning' ? ' is-on' : ''}`}>
          <span className="sc-live-dot" aria-hidden="true" />
          {status === 'scanning' ? 'Live' : status === 'starting' ? 'Starting' : 'Off'}
        </span>
      </div>

      {/* The video stays mounted while starting so the stream has a target. */}
      {(status === 'starting' || status === 'scanning') && (
        <div className="flex flex-col gap-md">
          <div className="sc-viewport">
            <video
              ref={videoRef}
              className="sc-video"
              muted
              playsInline
              autoPlay
            />
            {status === 'starting' && (
              <div className="sc-viewport-wait" aria-hidden="true">
                <div className="sc-tile"><Camera size={26} /></div>
                <p>Waiting for camera — allow access when your browser asks, or enter the ticket code.</p>
              </div>
            )}
            <div className="sc-frame" aria-hidden="true">
              <span className="sc-corner sc-corner-tl" />
              <span className="sc-corner sc-corner-tr" />
              <span className="sc-corner sc-corner-bl" />
              <span className="sc-corner sc-corner-br" />
              {status === 'scanning' && <span className="sc-scanline" />}
            </div>
          </div>
          <p className="sc-camera-caption" role="status">
            {status === 'starting' ? 'Starting camera…' : "Point the camera at the attendee's QR code"}
          </p>
        </div>
      )}

      {guidance && (
        <div className="sc-camera-off" role="alert">
          <div className="sc-tile sc-tile-lg">
            <Icon size={28} />
          </div>
          <div className="flex flex-col gap-xs" style={{ maxWidth: 380 }}>
            <p className="sc-camera-off-title">{guidance.title}</p>
            <p className="sc-camera-off-body">{guidance.body}</p>
          </div>
          {RETRYABLE.includes(status) && (
            <button type="button" className="om-btn-outline om-btn-sm" onClick={() => setAttempt(a => a + 1)}>
              <RotateCcw size={14} />
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  )
}
