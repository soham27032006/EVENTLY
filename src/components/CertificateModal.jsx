import { useRef, useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { Button } from '@figma/astraui'
import { X, Download, Copy, Share2, Maximize2 } from 'lucide-react'
import { decodeCertificate, buildVerifyUrl } from '../utils/certificate'
import { formatCheckInTime } from '../utils/checkIn'

export default function CertificateModal({ payload, onClose }) {
  const canvasRef = useRef(null)
  const bigCanvasRef = useRef(null)
  const closeBigRef = useRef(null)
  const openBigRef = useRef(null)
  const [fullScreen, setFullScreen] = useState(false)
  // The opener stays mounted under the overlay, so focus can go back to it.
  const closeFullScreen = () => {
    setFullScreen(false)
    openBigRef.current?.focus()
  }
  const [copyNote, setCopyNote] = useState('')

  const decoded = useMemo(() => decodeCertificate(payload), [payload])
  const verifyUrl = useMemo(() => buildVerifyUrl(payload), [payload])

  // The issuer store only holds valid payloads, so this is a safety net.
  useEffect(() => {
    if (!decoded.ok) onClose()
  }, [decoded.ok, onClose])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    // Same pattern as QRTicketModal: level M, 3x pixels shown at 180px.
    QRCode.toCanvas(canvas, verifyUrl, { width: 540, errorCorrectionLevel: 'M', margin: 0 }, () => {
      canvas.style.width = '180px'
      canvas.style.height = '180px'
    })
  }, [verifyUrl])

  useEffect(() => {
    if (!fullScreen) return
    const canvas = bigCanvasRef.current
    if (canvas) {
      QRCode.toCanvas(canvas, verifyUrl, { width: 1080, errorCorrectionLevel: 'M', margin: 4 }, () => {
        canvas.style.width = 'min(90vw, 78vh)'
        canvas.style.height = 'min(90vw, 78vh)'
      })
    }
    closeBigRef.current?.focus()
  }, [fullScreen, verifyUrl])

  // Escape closes the full-screen QR first, then the modal.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (fullScreen) closeFullScreen()
      else onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [fullScreen, onClose])

  useEffect(() => {
    if (!copyNote) return
    const t = setTimeout(() => setCopyNote(''), 2000)
    return () => clearTimeout(t)
  }, [copyNote])

  if (!decoded.ok) return null
  const { cert } = decoded

  const handleCopy = async () => {
    // Clipboard needs a secure context; the read-only field above is the fallback.
    try {
      await navigator.clipboard.writeText(verifyUrl)
      setCopyNote('Copied')
    } catch {
      setCopyNote("Couldn't copy, select the link above")
    }
  }

  const handleShare = async () => {
    try {
      const text = cert.type === 'award'
        ? `${cert.name} was awarded ${cert.awardTitle} at ${cert.eventTitle}`
        : `${cert.name} attended ${cert.eventTitle}`
      await navigator.share({ title: 'Evently certificate', text, url: verifyUrl })
    } catch (err) {
      if (err?.name !== 'AbortError') setCopyNote("Couldn't share, copy the link instead")
    }
  }

  // ponytail: exports only the verify QR (QRTicketModal pattern), not a rendered
  // certificate image; the printable certificate is /verify + window.print. Upgrade:
  // draw the preview text onto the canvas if a standalone image is ever needed.
  const handleDownload = async () => {
    const url = await QRCode.toDataURL(verifyUrl, { width: 720, errorCorrectionLevel: 'M', margin: 4 })
    const a = document.createElement('a')
    a.href = url
    a.download = `evently-certificate-${cert.cid}.png`
    a.click()
  }

  const canShare = typeof navigator.share === 'function'

  return (
    // Same glass dialog as AwardCertificateModal (om-aw-* classes in index.css).
    <div className="om-aw-backdrop" onClick={onClose}>
      <div
        className="om-aw-dialog animate-scale-in"
        style={{ width: 'min(480px, 100%)' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="certificate-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="om-aw-head">
          <div>
            <h2 id="certificate-modal-title" className="om-aw-title">
              {cert.type === 'award' ? 'Certificate of achievement' : 'Certificate of attendance'}
            </h2>
            <p className="om-aw-sub">
              For {cert.name}{cert.type === 'award' && cert.awardTitle ? ` · ${cert.awardTitle}` : ''}
            </p>
          </div>
          <button type="button" className="om-aw-close" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div>
          <span className="om-aw-label">Scan to verify</span>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div style={{ background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 10px 40px rgba(82, 80, 243, 0.25)' }}>
              <canvas ref={canvasRef} width={180} height={180} />
            </div>
          </div>
          <p className="om-aw-hint" style={{ textAlign: 'center' }}>The attendee scans this QR or opens the link to verify and save it.</p>
        </div>

        <div>
          <span className="om-aw-label">Details</span>
          <div style={{ padding: 14, borderRadius: 12, background: 'rgba(82, 80, 243, 0.08)', border: '1px solid rgba(167, 139, 250, 0.18)', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{cert.eventTitle}</p>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {cert.eventDate}{cert.category ? ` · ${cert.category}` : ''}
            </p>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Checked in {formatCheckInTime(cert.checkedInAt)}</p>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Issued by {cert.issuer || 'Organiser'}</p>
            <p style={{ fontSize: 12, color: 'var(--text-tertiary)', letterSpacing: '0.12em', marginTop: 4 }}>{cert.cid}</p>
          </div>
        </div>

        <div>
          <label className="om-aw-label" htmlFor="certificate-modal-link">Certificate link</label>
          <input
            id="certificate-modal-link"
            readOnly
            value={verifyUrl}
            onFocus={(e) => e.target.select()}
            className="om-aw-input"
          />
          <p className="om-aw-hint">Integrity-checked, not cryptographically signed yet.</p>
        </div>

        <div className="om-aw-foot" style={{ justifyContent: 'center' }}>
          <button type="button" className="om-btn-outline om-btn-sm" onClick={handleCopy}>
            <Copy size={14} /> Copy link
          </button>
          {canShare && (
            <button type="button" className="om-btn-outline om-btn-sm" onClick={handleShare}>
              <Share2 size={14} /> Share
            </button>
          )}
          <button type="button" className="om-btn-outline om-btn-sm" onClick={handleDownload}>
            <Download size={14} /> Download PNG
          </button>
          <button ref={openBigRef} type="button" className="om-btn-primary om-btn-sm" onClick={() => setFullScreen(true)}>
            <Maximize2 size={14} /> Show QR full-screen
          </button>
        </div>
        <p className="om-aw-hint" style={{ textAlign: 'center', marginTop: 0 }} role="status">{copyNote}</p>
      </div>

      {fullScreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Certificate QR, full screen"
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed', inset: 0, zIndex: 60, background: '#fff',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16,
          }}
        >
          <canvas ref={bigCanvasRef} width={360} height={360} />
          <p style={{ color: '#111', fontWeight: 600, fontSize: '1.1rem' }}>{cert.name}</p>
          <p style={{ color: '#444' }}>{cert.eventTitle}</p>
          <Button ref={closeBigRef} variant="neutral" onClick={closeFullScreen}>
            Close
          </Button>
        </div>
      )}
    </div>
  )
}
