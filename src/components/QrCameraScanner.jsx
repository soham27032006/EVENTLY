import { useEffect, useRef, useState } from 'react'
import { Button } from '@figma/astraui'
import { Lock, CameraOff, ShieldAlert, VideoOff, AlertTriangle, RotateCcw } from 'lucide-react'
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
    <div className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-lg">
      {/* The video stays mounted while starting so the stream has a target. */}
      {(status === 'starting' || status === 'scanning') && (
        <div className="flex flex-col gap-md">
          <div className="relative overflow-hidden rounded-corner-lg" style={{ aspectRatio: '1 / 1', background: '#000' }}>
            <video
              ref={videoRef}
              className="w-full object-cover"
              style={{ height: '100%', display: 'block' }}
              muted
              playsInline
              autoPlay
            />
            <div
              className="rounded-corner-lg"
              aria-hidden="true"
              style={{ position: 'absolute', inset: '15%', border: '2px solid rgba(255,255,255,0.85)' }}
            />
          </div>
          <p className="text-label-sm text-text-secondary text-center" role="status">
            {status === 'starting' ? 'Starting camera…' : "Point the camera at the attendee's QR code"}
          </p>
        </div>
      )}

      {guidance && (
        <div className="flex flex-col items-center text-center gap-md py-xl" role="alert">
          <div className="rounded-corner-lg p-lg" style={{ background: 'var(--brand-tertiary)' }}>
            <Icon size={28} className="text-brand-primary" />
          </div>
          <div className="flex flex-col gap-xs" style={{ maxWidth: 380 }}>
            <p className="text-label text-text-primary font-semibold">{guidance.title}</p>
            <p className="text-label-sm text-text-secondary" style={{ lineHeight: 1.6 }}>{guidance.body}</p>
          </div>
          {RETRYABLE.includes(status) && (
            <Button variant="neutral" size="small" iconStart={<RotateCcw size={14} />} onClick={() => setAttempt(a => a + 1)}>
              Try again
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
