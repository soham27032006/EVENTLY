import { useRef, useEffect } from 'react'
import QRCode from 'qrcode'
import { Button, Badge } from '@figma/astraui'
import { X, Download, CheckCircle2 } from 'lucide-react'

export default function QRTicketModal({ event, ticketCode, registrantName, onClose }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, `EVENTLY:${ticketCode}:${event.id}`, {
        width: 180,
        errorCorrectionLevel: 'H',
        margin: 0,
      })
    }
  }, [ticketCode, event.id])

  const handleDownload = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const url = canvas.toDataURL('image/png')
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
          <h2 className="text-heading text-text-primary">You're registered!</h2>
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
