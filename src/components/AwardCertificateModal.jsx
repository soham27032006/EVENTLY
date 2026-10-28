import { useEffect, useState } from 'react'
import { X, Trophy, Upload, ImageOff } from 'lucide-react'
import { AWARD_PRESETS } from '../utils/certificate'

// Organiser picks an award title (preset or custom), an optional short note and
// an optional certificate design. Designs are stored per event as data URLs in
// localStorage, so they are capped at MAX_DESIGN_BYTES and reusable across awards.
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_DESIGN_BYTES = 1.5 * 1024 * 1024
const MAX_TEXT = 40

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

export default function AwardCertificateModal({ attendee, existing, designs, onAddDesign, onIssue, onClose }) {
  const [title, setTitle] = useState(existing?.awardTitle ?? '')
  const [note, setNote] = useState(existing?.awardNote ?? '')
  const [designId, setDesignId] = useState(
    existing?.designId && designs.some(d => d.id === existing.designId) ? existing.designId : ''
  )
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Use a PNG, JPG or WebP image.')
      return
    }
    if (file.size > MAX_DESIGN_BYTES) {
      setError(`That image is ${(file.size / 1024 / 1024).toFixed(1)} MB. Designs must be 1.5 MB or smaller, so compress or resize it first.`)
      return
    }
    setBusy(true)
    try {
      const res = onAddDesign(file.name, await readAsDataUrl(file))
      if (res.ok) setDesignId(res.design.id)
      else setError(res.reason === 'storage-full'
        ? "Browser storage is full, so this design couldn't be saved. Try a smaller image."
        : 'Use a PNG, JPG or WebP image.')
    } catch {
      setError("Couldn't read that file.")
    } finally {
      setBusy(false)
    }
  }

  const handleIssue = () => {
    if (!title.trim()) { setError('Pick or type an award title.'); return }
    const res = onIssue({ awardTitle: title.trim(), awardNote: note.trim(), designId })
    if (!res.ok) setError(res.reason === 'not-checked-in'
      ? 'Awards can only go to checked-in attendees.'
      : "Couldn't issue this award: the check-in record is incomplete.")
  }

  return (
    <div className="om-aw-backdrop" onClick={onClose}>
      <div
        className="om-aw-dialog animate-scale-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="om-aw-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="om-aw-head">
          <div>
            <h2 id="om-aw-title" className="om-aw-title">{existing ? 'Change award' : 'Award certificate'}</h2>
            <p className="om-aw-sub">For {attendee.name}{existing ? ` · replaces "${existing.awardTitle}"` : ''}</p>
          </div>
          <button type="button" className="om-aw-close" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div>
          <span className="om-aw-label" id="om-aw-presets">Award title</span>
          <div className="om-aw-presets" role="group" aria-labelledby="om-aw-presets">
            {AWARD_PRESETS.map(p => (
              <button
                key={p}
                type="button"
                className="om-aw-preset"
                aria-pressed={title === p}
                onClick={() => { setTitle(p); setError('') }}
              >
                {p}
              </button>
            ))}
          </div>
          <input
            className="om-aw-input"
            style={{ marginTop: 10 }}
            value={title}
            maxLength={MAX_TEXT}
            onChange={e => { setTitle(e.target.value); setError('') }}
            aria-label="Custom award title"
            placeholder="Or type a custom title, e.g. Best Pitch"
          />
        </div>

        <div>
          <label className="om-aw-label" htmlFor="om-aw-note">Citation (optional)</label>
          <input
            id="om-aw-note"
            className="om-aw-input"
            value={note}
            maxLength={MAX_TEXT}
            onChange={e => setNote(e.target.value)}
            placeholder="e.g. For an outstanding AI prototype"
          />
          <p className="om-aw-hint">Up to {MAX_TEXT} characters.</p>
        </div>

        <div>
          <span className="om-aw-label" id="om-aw-designs">Certificate design</span>
          <div className="om-aw-designs" role="group" aria-labelledby="om-aw-designs">
            <button type="button" className="om-aw-design" aria-pressed={designId === ''} onClick={() => setDesignId('')}>
              <ImageOff size={14} /> Evently default
            </button>
            {designs.map(d => (
              <button
                key={d.id}
                type="button"
                className="om-aw-design"
                aria-pressed={designId === d.id}
                aria-label={`Use design ${d.name}`}
                onClick={() => setDesignId(d.id)}
              >
                <img src={d.dataUrl} alt="" />
              </button>
            ))}
          </div>
          <label className="om-btn-outline om-btn-sm om-aw-upload" style={{ marginTop: 10 }}>
            <Upload size={14} /> {busy ? 'Uploading…' : 'Upload design'}
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} disabled={busy} />
          </label>
          <p className="om-aw-hint">
            PNG, JPG or WebP, max 1.5 MB, landscape works best. Uploaded designs are saved for this event, so you can reuse
            one for 1st, 2nd and 3rd place. The name, award and event are printed in the centre.
          </p>
        </div>

        {error && <p className="om-aw-error" role="alert">{error}</p>}

        <div className="om-aw-foot">
          <button type="button" className="om-btn-outline om-btn-sm" onClick={onClose}>Cancel</button>
          <button type="button" className="om-btn-primary om-btn-sm" onClick={handleIssue} disabled={busy}>
            <Trophy size={14} /> {existing ? 'Re-issue award' : 'Issue award'}
          </button>
        </div>
      </div>
    </div>
  )
}
