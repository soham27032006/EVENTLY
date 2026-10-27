import { useState, useEffect } from 'react'
import { IconButton } from '@figma/astraui'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'

export default function PhotoModal({ photos, initialIndex = 0, title, onClose }) {
  const safePhotos = Array.isArray(photos) && photos.length > 0 ? photos : null
  const [idx, setIdx] = useState(initialIndex)

  // Escape closes the gallery, like the other modals.
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!safePhotos) return null

  const prev = () => setIdx((i) => (i - 1 + safePhotos.length) % safePhotos.length)
  const next = () => setIdx((i) => (i + 1) % safePhotos.length)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-content bg-surface-bg rounded-corner-lg overflow-hidden"
        style={{ width: 'min(90vw, 840px)', maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-xl py-lg border-b border-border-secondary">
          <span className="text-label text-text-primary font-semibold">{title}</span>
          <div className="flex items-center gap-md">
            {safePhotos.length > 1 && (
              <span className="text-video-title text-text-secondary">
                {idx + 1} / {safePhotos.length}
              </span>
            )}
            <IconButton icon={<X size={16} />} variant="subtle" size="small" onClick={onClose} />
          </div>
        </div>

        <div className="relative bg-bg-faint overflow-hidden" style={{ aspectRatio: '16/9' }}>
          <img
            key={idx}
            src={safePhotos[idx]}
            alt={`${title} photo ${idx + 1}`}
            className="animate-fade-in"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />

          {safePhotos.length > 1 && (
            <>
              <button
                onClick={prev}
                className="absolute left-md top-1/2 -translate-y-1/2 bg-surface-bg rounded-full p-sm shadow-sm opacity-90 hover:opacity-100 transition-opacity"
                aria-label="Previous photo"
              >
                <ChevronLeft size={20} className="text-text-primary" />
              </button>
              <button
                onClick={next}
                className="absolute right-md top-1/2 -translate-y-1/2 bg-surface-bg rounded-full p-sm shadow-sm opacity-90 hover:opacity-100 transition-opacity"
                aria-label="Next photo"
              >
                <ChevronRight size={20} className="text-text-primary" />
              </button>
            </>
          )}
        </div>

        {safePhotos.length > 1 && (
          <div className="flex justify-center gap-sm p-lg">
            {safePhotos.map((_, i) => (
              <button
                key={i}
                onClick={() => setIdx(i)}
                className={`w-2 h-2 rounded-full transition-all ${i === idx ? 'bg-brand-primary w-4' : 'bg-border-primary'}`}
                aria-label={`Photo ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
