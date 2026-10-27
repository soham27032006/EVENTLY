import { useRef, useEffect, useMemo } from 'react'
import QRCode from 'qrcode'
import { Button, Badge } from '@figma/astraui'
import { X, Download, CheckCircle2 } from 'lucide-react'
import { encodeTicket } from '../utils/ticket'

export default function QRTicketModal({ event, ticketCode, registrantName, registrationId, registrantEmail, onClose }) {
  const canvasRef = useRef(null)

  // Self-contained payload so an organiser on another device can check in from
  // the QR alone. Memoised so iat stays fixed while the modal is open.
  const payload = useMemo(
    () =>
      encodeTicket({
        eventId: event.id,
        eventTitle: event.title,
        eventDate: event.date,
        registrationId,
        name: registrantName,
        email: registrantEmail,
        ticketCode,
      }),
    [event.id, event.title, event.date, registrationId, registrantName, registrantEmail, ticketCode],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    // Level M: the full payload at level H gets too dense to scan off a phone.
    // Rendered at 3x pixels and shown at the original 180px for sharper scans.
    QRCode.toCanvas(canvas, payload, { width: 540, errorCorrectionLevel: 'M', margin: 0 }, () => {
      canvas.style.width = '180px'
      canvas.style.height = '180px'
    })
  }, [payload])

  // Escape closes the modal, like CertificateModal.
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleDownload = async () => {
    // The PNG gets its own quiet zone (margin 4); on screen the white card's
    // padding provides it.
    const url = await QRCode.toDataURL(payload, { width: 720, errorCorrectionLevel: 'M', margin: 4 })
    const a = document.createElement('a')
    a.href = url
    a.download = `evently-ticket-${ticketCode}.png`
    a.click()
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content bg-surface-bg rounded-corner-lg overflow-hidden"
        style={{ width: 'min(90vw, 420px)' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-brand-tertiary px-xl py-xl text-center border-b border-border-secondary">
          <div className="flex justify-end mb-md">
            <button onClick={onClose} aria-label="Close">
              <X size={18} className="text-text-secondary hover:text-text-primary transition-colors" />
            </button>
          </div>
          <div className="flex justify-center mb-md animate-scale-in">
            <CheckCircle2 size={40} className="text-brand-primary" />
          </div>
          <h2 id="ticket-modal-title" className="text-heading text-text-primary">You're registered!</h2>
          <p className="text-label-sm text-text-secondary mt-xs">
            Show this QR code at the entrance
          </p>
        </div>

        <div className="flex flex-col items-center gap-lg px-xl py-xl">
          <div className="bg-white rounded-corner-lg p-xl shadow-sm">
            <canvas ref={canvasRef} width={180} height={180} />
          </div>

          <div className="w-full bg-bg-faint rounded-corner-md p-lg flex flex-col gap-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-label text-text-primary font-semibold">{event.title}</p>
                <p className="text-label-sm text-text-secondary mt-xs">{registrantName}</p>
              </div>
              <Badge label="Confirmed" variant="success" />
            </div>
            <div className="border-t border-border-secondary pt-sm mt-xs flex flex-col gap-xs">
              <p className="text-video-title text-text-secondary">{event.date} · {event.time}</p>
              <p className="text-video-title text-text-secondary">{event.location}</p>
            </div>
            <div className="border-t border-border-secondary pt-sm mt-xs">
              <p className="text-video-title text-text-tertiary font-medium tracking-widest uppercase">
                {ticketCode}
              </p>
            </div>
          </div>

          <Button
            variant="neutral"
            size="small"
            iconStart={<Download size={14} />}
            onClick={handleDownload}
          >
            Download QR
          </Button>
        </div>
      </div>
    </div>
  )
}
