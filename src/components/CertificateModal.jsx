import { useRef, useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { Button } from '@figma/astraui'
import { X, Download, Award, Copy, Share2, Maximize2 } from 'lucide-react'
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
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content bg-surface-bg rounded-corner-lg overflow-hidden"
        style={{ width: 'min(90vw, 440px)' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="certificate-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-brand-tertiary px-xl py-xl text-center border-b border-border-secondary">
          <div className="flex justify-end mb-md">
            <button onClick={onClose} aria-label="Close">
              <X size={18} className="text-text-secondary hover:text-text-primary transition-colors" />
            </button>
          </div>
          <div className="flex justify-center mb-md animate-scale-in">
            <Award size={40} className="text-brand-primary" />
          </div>
          <h2 id="certificate-modal-title" className="text-heading text-text-primary">
            {cert.type === 'award' ? 'Certificate of achievement' : 'Certificate of attendance'}
          </h2>
          {cert.type === 'award' && (
            <p className="text-label text-brand-primary font-semibold mt-xs">{cert.awardTitle}</p>
          )}
          <p className="text-label-sm text-text-secondary mt-xs">
            The attendee scans this QR or opens the link to verify and save it
          </p>
        </div>

        <div className="flex flex-col items-center gap-lg px-xl py-xl">
          <div className="bg-white rounded-corner-lg p-xl shadow-sm">
            <canvas ref={canvasRef} width={180} height={180} />
          </div>

          <div className="w-full bg-bg-faint rounded-corner-md p-lg flex flex-col gap-sm">
            <div>
              <p className="text-label text-text-primary font-semibold">{cert.eventTitle}</p>
              <p className="text-label-sm text-text-secondary mt-xs">{cert.name}</p>
            </div>
            <div className="border-t border-border-secondary pt-sm mt-xs flex flex-col gap-xs">
              <p className="text-video-title text-text-secondary">
                {cert.eventDate}{cert.category ? ` · ${cert.category}` : ''}
              </p>
              <p className="text-video-title text-text-secondary">Checked in {formatCheckInTime(cert.checkedInAt)}</p>
              <p className="text-video-title text-text-secondary">Issued by {cert.issuer || 'Organiser'}</p>
            </div>
            <div className="border-t border-border-secondary pt-sm mt-xs">
              <p className="text-video-title text-text-tertiary font-medium tracking-widest uppercase">{cert.cid}</p>
            </div>
          </div>

          <p className="text-video-title text-text-tertiary text-center">
            Integrity-checked, not cryptographically signed yet.
          </p>

          <input
            readOnly
            value={verifyUrl}
            aria-label="Certificate link"
            onFocus={(e) => e.target.select()}
            className="w-full rounded-corner-md px-md py-sm text-video-title text-text-primary"
            style={{ background: 'var(--surface-bg)', border: '1px solid var(--border-primary)', outline: 'none' }}
          />

          <div className="flex flex-wrap justify-center gap-sm">
            <Button variant="neutral" size="small" iconStart={<Copy size={14} />} onClick={handleCopy}>
              Copy link
            </Button>
            {canShare && (
              <Button variant="neutral" size="small" iconStart={<Share2 size={14} />} onClick={handleShare}>
                Share
              </Button>
            )}
            <Button variant="neutral" size="small" iconStart={<Download size={14} />} onClick={handleDownload}>
              Download PNG
            </Button>
            <Button ref={openBigRef} variant="neutral" size="small" iconStart={<Maximize2 size={14} />} onClick={() => setFullScreen(true)}>
              Show QR full-screen
            </Button>
          </div>
          <p className="text-video-title text-text-secondary" role="status">{copyNote}</p>
        </div>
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
