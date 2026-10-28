import { useState, useId, useRef, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Badge } from '@figma/astraui'
import AnalogTimePicker, { parseTime } from '../components/AnalogTimePicker'
import {
  ArrowRight, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, CalendarDays, MapPin, Tag, Upload, Plus, X,
  Bold, Italic, List, Link, Users, Type, FileText, LayoutGrid, Eye, Lightbulb, CircleCheck, Megaphone,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useEvents } from '../context/EventsContext'
import { usePlan } from '../context/SubscriptionContext'
import { UpgradePrompt } from '../components/PlanGate'
import { countActiveEvents, isActiveEvent, formatLimit } from '../utils/subscription'
import { CATEGORIES } from '../data/events'
import { richText, markdownToHtml, htmlToMarkdown } from '../utils/richText'

const CATEGORY_COVERS = {
  Music:  'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&q=85',
  Tech:   'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&q=85',
  Arts:   'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=85',
  Sports: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&q=85',
  Social: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&q=85',
  Food:   'https://images.unsplash.com/photo-1555244162-803834f70033?w=1200&q=85',
  All:    'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&q=85',
}

function NativeSelect({ label, value, options, onChange, icon: Icon, required }) {
  const id = useId()
  return (
    <div className="ce-field">
      <label htmlFor={id} className="ce-label">{label}{required && <span className="ce-req" aria-hidden="true"> *</span>}</label>
      <div className="ce-control">
        {Icon && <Icon size={16} className="ce-icon" aria-hidden="true" />}
        <select
          id={id}
          name={id}
          value={value}
          onChange={e => onChange(e.target.value)}
          className="ce-input"
          aria-required={required || undefined}
        >
          {options.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className="text-text-tertiary pointer-events-none absolute"
          style={{ right: 12, top: '50%', transform: 'translateY(-50%)' }}
        />
      </div>
    </div>
  )
}

// Events store dates as display strings ("Fri, 20 Sep 2026") since every consumer
// just renders them. The picker works in ISO and converts on the way in/out.
const toDisplayDate = (iso) => {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  // en-GB already yields "Sun, 20 Sept 2026"; seed data uses "Sep", so trim it.
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
  }).replace('Sept', 'Sep')
}

const toISODate = (display) => {
  const t = new Date(display)
  if (isNaN(t)) return ''
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}

// Local YYYY-MM-DD (toISOString would shift the day across timezones).
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const parseYmd = (s) => { const [y, m, d] = String(s).split('-').map(Number); return y ? new Date(y, m - 1, d) : null }

// Custom calendar popover: the native date picker popup can't be styled.
function DateField({ label, value, onChange, min, required }) {
  const id = useId()
  const wrapRef = useRef(null)
  const [open, setOpen] = useState(false)
  const selected = parseYmd(value)
  const [view, setView] = useState(() => { const d = selected ?? new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const today = ymd(new Date())

  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const y = view.getFullYear(), m = view.getMonth()
  const lead = new Date(y, m, 1).getDay()
  const days = Array.from({ length: 42 }, (_, i) => new Date(y, m, i - lead + 1))
  const pick = (s) => { onChange(s); setOpen(false) }
  const shift = (n) => setView(new Date(y, m + n, 1))

  return (
    <div className="ce-field" ref={wrapRef} style={{ position: 'relative' }}>
      <label htmlFor={id} className="ce-label">{label}{required && <span className="ce-req" aria-hidden="true"> *</span>}</label>
      <div className="ce-control">
        <CalendarDays size={16} className="ce-icon" aria-hidden="true" />
        <button
          id={id}
          type="button"
          className="ce-input ce-date-btn"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-required={required || undefined}
          onClick={() => { if (selected) setView(new Date(selected.getFullYear(), selected.getMonth(), 1)); setOpen(o => !o) }}
        >
          {selected
            ? selected.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
            : <span className="ce-date-ph">Select date</span>}
        </button>
      </div>

      {open && (
        <div className="ce-cal" role="dialog" aria-label="Choose date">
          <div className="ce-cal-head">
            <button type="button" className="ce-cal-nav" aria-label="Previous month" onClick={() => shift(-1)}><ChevronLeft size={16} aria-hidden="true" /></button>
            <span className="ce-cal-title">{view.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</span>
            <button type="button" className="ce-cal-nav" aria-label="Next month" onClick={() => shift(1)}><ChevronRight size={16} aria-hidden="true" /></button>
          </div>
          <div className="ce-cal-grid">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <span key={d} className="ce-cal-wd">{d}</span>)}
            {days.map(d => {
              const s = ymd(d)
              const disabled = Boolean(min) && s < min
              return (
                <button
                  key={s}
                  type="button"
                  disabled={disabled}
                  aria-pressed={s === value}
                  aria-label={d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  className={`ce-cal-day${d.getMonth() !== m ? ' is-out' : ''}${s === today ? ' is-today' : ''}${s === value ? ' is-sel' : ''}`}
                  onClick={() => pick(s)}
                >
                  {d.getDate()}
                </button>
              )
            })}
          </div>
          <div className="ce-cal-foot">
            <button type="button" className="ce-cal-link" onClick={() => pick('')}>Clear</button>
            <button type="button" className="ce-cal-link" disabled={Boolean(min) && today < min} onClick={() => pick(today)}>Today</button>
          </div>
        </div>
      )}
    </div>
  )
}

function makeSlug(title, id) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + id.replace('org-', '')
}

export default function OrgCreateEvent() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { user } = useAuth()
  const { events, addEvent, updateEvent, getEventsByOrganiser } = useEvents()
  const { plan, limit } = usePlan()

  const isEdit = Boolean(id)
  const existing = id ? events.find(e => e.id === id) : undefined
  // UI-only state for the description toolbar and the tips card.
  const descRef = useRef(null)
  const [tipsOpen, setTipsOpen] = useState(true)

  // Plan limits are checked only when an action would raise the count; events
  // already over a limit (after a downgrade) are never touched.
  const activeCount = countActiveEvents(user ? getEventsByOrganiser(user.email) : [], Date.now())
  const eventLimit = limit('activeEvents')
  const capLimit = limit('registrationsPerEvent')
  const atEventLimit = !isEdit && activeCount >= eventLimit
  const [limitNote, setLimitNote] = useState(false)

  const [title, setTitle]       = useState(existing?.title ?? '')
  const [category, setCategory] = useState(existing?.category ?? 'Social')
  const [dateISO, setDateISO]   = useState(existing?.date ? toISODate(existing.date) : '')
  const date = toDisplayDate(dateISO)
  // Stored as "6:00 PM – 9:00 PM"; each half is picked on an analog clock.
  const [startTime, setStartTime] = useState(() => (existing?.time ?? '').split(/\s*[–-]\s*/)[0] ?? '')
  const [endTime, setEndTime]     = useState(() => (existing?.time ?? '').split(/\s*[–-]\s*/)[1] ?? '')
  const time = parseTime(startTime) && parseTime(endTime) ? `${startTime} – ${endTime}` : ''
  const [location, setLocation] = useState(existing?.location ?? '')
  const [capacity, setCapacity] = useState(String(existing?.capacity ?? 50))
  const [price, setPrice]       = useState(existing?.price ?? 'Free')
  const [description, setDescription] = useState(existing?.description ?? '')
  // Fill the contentEditable description once (edit mode prefill).
  useEffect(() => {
    if (descRef.current) descRef.current.innerHTML = markdownToHtml(description)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [tags, setTags]         = useState(existing?.tags.join(', ') ?? '')
  const [coverImage, setCoverImage] = useState(existing?.coverPhoto ?? '')
  const [errors, setErrors]     = useState({})

  const handleImageFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErrors(p => ({ ...p, cover: 'Please choose an image file.' }))
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      // Events live in localStorage (~5MB total), so a raw phone photo as base64
      // blows the quota and the event silently fails to save. Downscale to at
      // most 1200px wide JPEG first — that keeps covers well under 300KB.
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, 1200 / img.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        setCoverImage(canvas.toDataURL('image/jpeg', 0.72))
        setErrors(p => ({ ...p, cover: '' }))
      }
      img.onerror = () => setErrors(p => ({ ...p, cover: 'Could not read that image.' }))
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  }
  const [saved, setSaved]       = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const validate = () => {
    const errs = {}
    if (!title.trim()) errs.title = 'Event title is required.'
    if (!date.trim()) errs.date = 'Date is required.'
    if (!time) errs.time = 'Pick a start and end time.'
    if (!location.trim()) errs.location = 'Location is required.'
    if (!capacity || isNaN(Number(capacity)) || Number(capacity) < 1) errs.capacity = 'Enter a valid capacity (min 1).'
    else if (Number(capacity) > capLimit && Number(capacity) > (existing?.capacity ?? 0)) {
      errs.capacity = `Your ${plan.name} plan allows up to ${formatLimit(capLimit)} attendees per event.`
      errs.capacityUpgrade = true
    }
    if (!description.trim()) errs.description = 'Description is required.'
    return errs
  }

  const nextStatus = (cap) =>
    isEdit && existing
      ? (existing.registered >= cap ? 'full' : existing.registered >= cap * 0.8 ? 'almost-full' : 'open')
      : 'open'

  const handleSubmit = (e) => {
    e.preventDefault()
    if (submitting) return
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    const parsedCap = Math.max(1, parseInt(capacity, 10))
    // Editing always recomputes status, so it can re-open a cancelled event.
    const becomesActive =
      isActiveEvent({ status: nextStatus(parsedCap), date }, Date.now()) &&
      !isActiveEvent(isEdit ? existing : null, Date.now())
    if (becomesActive && activeCount >= eventLimit) { setLimitNote(true); return }

    setSubmitting(true)
    const tagArr = tags.split(',').map(t => t.trim()).filter(Boolean)
    // Store only the user-uploaded image (or empty string).
    // getEventCover() in display components will pick a unique pool image when empty.
    const cover = coverImage || ''

    try {
      if (isEdit && existing) {
        updateEvent(existing.id, {
          title: title.trim(),
          category,
          date: date.trim(),
          time: time.trim(),
          location: location.trim(),
          capacity: parsedCap,
          price: price.trim() || 'Free',
          description: description.trim(),
          longDescription: description.trim(),
          tags: tagArr,
          coverPhoto: cover,
          status: nextStatus(parsedCap),
        })
        setSaved(true)
        setTimeout(() => navigate(`/org/events/${existing.id}/manage`), 600)
      } else {
        const tmpId = `org-${Date.now()}`
        const slug = makeSlug(title.trim(), tmpId)
        addEvent({
          id: tmpId,
          slug,
          title: title.trim(),
          category,
          date: date.trim(),
          time: time.trim(),
          location: location.trim(),
          capacity: parsedCap,
          registered: 0,
          price: price.trim() || 'Free',
          description: description.trim(),
          longDescription: description.trim(),
          coverPhoto: cover,
          photos: cover ? [cover] : [],
          organizer: user?.club || user?.name || 'Event Organiser',
          tags: tagArr,
          status: 'open',
          createdByEmail: user?.email ?? '',
        })
        setSaved(true)
        setTitle(''); setCategory('Social'); setDateISO(''); setStartTime(''); setEndTime('')
        setLocation(''); setCapacity('50'); setPrice('Free')
        setDescription(''); setTags(''); setCoverImage('')
        setTimeout(() => navigate(`/org/events/${tmpId}/manage`), 600)
      }
    } finally {
      setSubmitting(false)
    }
  }

  // An unknown id must not fall through to the create path on save.
  if (isEdit && !existing) {
    return (
      <div className="p-2xl flex flex-col items-center gap-lg text-center">
        <p className="text-label text-text-primary">Event not found.</p>
        <Button variant="neutral" onClick={() => navigate('/org/events')}>Back to dashboard</Button>
      </div>
    )
  }

  // updateEvent only changes the organiser's own events, so a form for a seed
  // event or someone else's event would "save" without changing anything.
  // Same ownership rule as getEventsByOrganiser.
  const isOwner = Boolean(existing?.createdByEmail) && existing.createdByEmail === user?.email
  if (isEdit && !isOwner) {
    return (
      <div className="p-2xl flex flex-col items-center gap-lg text-center">
        <p className="text-label text-text-primary">You can't edit this event.</p>
        <p className="text-label-sm text-text-secondary">Only the organiser who created it can change its details.</p>
        <Button variant="neutral" onClick={() => navigate(`/org/events/${existing.id}/manage`)}>Back to event</Button>
      </div>
    )
  }

  const isFree = price === 'Free'
  const presetCovers = [...new Set(Object.values(CATEGORY_COVERS))]

  // Description is a contentEditable box (so bold/italic/list/link show while
  // typing); state keeps the markdown subset from utils/richText.
  // ponytail: document.execCommand is deprecated but still supported by every
  // browser and needs no editor dependency; swap for a library if it ever breaks.
  const syncDesc = () => {
    if (!descRef.current) return
    setDescription(htmlToMarkdown(descRef.current)); setErrors(p => ({ ...p, description: '' }))
  }
  const formatDesc = (kind) => {
    const el = descRef.current
    if (!el) return
    el.focus()
    if (kind === 'bold') document.execCommand('bold')
    else if (kind === 'italic') document.execCommand('italic')
    else if (kind === 'list') document.execCommand('insertUnorderedList')
    else {
      const url = window.prompt('Link URL', 'https://')?.trim()
      if (!url || !/^(https?:\/\/|mailto:)/i.test(url)) return
      if (window.getSelection()?.isCollapsed) document.execCommand('insertText', false, url)
      if (!window.getSelection()?.isCollapsed) document.execCommand('createLink', false, url)
      else {
        // insertText leaves the caret after the URL; select it back to link it.
        const sel = window.getSelection()
        const r = sel.getRangeAt(0)
        r.setStart(r.startContainer, Math.max(0, r.startOffset - url.length))
        sel.removeAllRanges(); sel.addRange(r)
        document.execCommand('createLink', false, url)
        sel.collapseToEnd()
      }
    }
    syncDesc()
  }
  const imgFallback = (ev) => { ev.currentTarget.style.visibility = 'hidden' }

  const req = <span className="ce-req" aria-hidden="true"> *</span>

  return (
    <div className="p-2xl ce-page flex flex-col gap-xl animate-fade-up">
      <div className="flex items-start justify-between gap-lg">
        <div className="flex flex-col gap-xs">
          <h1 className="ce-h1 text-text-primary">
            {isEdit ? 'Edit event details' : <>Create a <span className="ce-accent">new event</span></>}
          </h1>
          <p className="ce-subtitle">
            Bring your idea to campus. Fill in the details below to create your event.
          </p>
        </div>
        {saved && <Badge label="Saved!" variant="success" />}
      </div>

      {(atEventLimit || limitNote) && (
        <UpgradePrompt limit="activeEvents" value={activeCount + 1}>
          {plan.name} plan: up to {formatLimit(eventLimit)} active {eventLimit === 1 ? 'event' : 'events'}. You have {activeCount}.
          Cancel or finish an event, or upgrade to publish more.
        </UpgradePrompt>
      )}

      <div className="ce-layout">
        <form id="create-event-form" onSubmit={handleSubmit} className="ce-form" noValidate>
          {/* 1. Basic information */}
          <section className="ce-card" aria-labelledby="ce-h1">
            <div className="ce-card-head">
              <span className="ce-step" aria-hidden="true">1</span>
              <div>
                <h2 id="ce-h1" className="ce-card-title">Basic information</h2>
                <p className="ce-card-sub">Tell us the main details about your event.</p>
              </div>
            </div>

            <div className="ce-row-2">
              <div className="ce-field">
                <div className="ce-label-row">
                  <label htmlFor="ce-title" className="ce-label">Event title{req}</label>
                  <span className="ce-counter">{title.length}/100</span>
                </div>
                <div className="ce-control">
                  <Type size={16} className="ce-icon" aria-hidden="true" />
                  <input
                    id="ce-title"
                    name="title"
                    className="ce-input"
                    placeholder="e.g. Annual Tech Symposium"
                    value={title}
                    aria-required="true"
                    aria-invalid={Boolean(errors.title) || undefined}
                    aria-describedby={errors.title ? 'ce-title-err' : undefined}
                    onChange={e => { setTitle(e.target.value); setErrors(p => ({ ...p, title: '' })) }}
                  />
                </div>
                {errors.title && <p id="ce-title-err" className="ce-error">{errors.title}</p>}
              </div>

              <NativeSelect
                label="Category"
                icon={LayoutGrid}
                required
                value={category}
                options={CATEGORIES.filter(c => c !== 'All').map(c => ({ value: c, label: c }))}
                onChange={setCategory}
              />
            </div>

            <div className="ce-field">
              <div className="ce-label-row">
                <label id="ce-desc-label" className="ce-label" onClick={() => descRef.current?.focus()}>Description{req}</label>
                <span className="ce-counter">{description.length}/500</span>
              </div>
              <div className="ce-control ce-control-area">
                <FileText size={16} className="ce-icon" aria-hidden="true" />
                <div
                  id="ce-desc"
                  ref={descRef}
                  contentEditable
                  suppressContentEditableWarning
                  role="textbox"
                  aria-multiline="true"
                  aria-labelledby="ce-desc-label"
                  className="ce-input ce-editor"
                  data-empty={description ? undefined : 'true'}
                  data-placeholder="What should attendees expect? Include agenda, speakers, highlights, requirements..."
                  aria-required="true"
                  aria-invalid={Boolean(errors.description) || undefined}
                  aria-describedby={errors.description ? 'ce-desc-err' : undefined}
                  onInput={syncDesc}
                />
              </div>
              <div className="ce-toolbar" role="toolbar" aria-label="Description formatting">
                {/* onMouseDown preventDefault keeps the text selection in the editor. */}
                <button type="button" className="ce-tool" aria-label="Bold" onMouseDown={e => e.preventDefault()} onClick={() => formatDesc('bold')}><Bold size={14} aria-hidden="true" /></button>
                <button type="button" className="ce-tool" aria-label="Italic" onMouseDown={e => e.preventDefault()} onClick={() => formatDesc('italic')}><Italic size={14} aria-hidden="true" /></button>
                <button type="button" className="ce-tool" aria-label="Bulleted list" onMouseDown={e => e.preventDefault()} onClick={() => formatDesc('list')}><List size={14} aria-hidden="true" /></button>
                <button type="button" className="ce-tool" aria-label="Insert link" onMouseDown={e => e.preventDefault()} onClick={() => formatDesc('link')}><Link size={14} aria-hidden="true" /></button>
              </div>
              {errors.description && <p id="ce-desc-err" className="ce-error">{errors.description}</p>}
            </div>
          </section>

          {/* 2. Date, time and location */}
          <section className="ce-card" aria-labelledby="ce-h2">
            <div className="ce-card-head">
              <span className="ce-step" aria-hidden="true">2</span>
              <div>
                <h2 id="ce-h2" className="ce-card-title">Date, time and location</h2>
                <p className="ce-card-sub">When and where is your event happening?</p>
              </div>
            </div>

            <div className="ce-row-3">
              <DateField
                label="Date"
                required
                value={dateISO}
                min={isEdit ? undefined : new Date().toISOString().slice(0, 10)}
                onChange={v => { setDateISO(v); setErrors(p => ({ ...p, date: '' })) }}
              />
              <div className="ce-time">
                <AnalogTimePicker
                  label="Start time"
                  value={startTime}
                  placeholder="Select time"
                  onChange={v => { setStartTime(v); setErrors(p => ({ ...p, time: '' })) }}
                />
              </div>
              <div className="ce-time">
                <AnalogTimePicker
                  label="End time"
                  value={endTime}
                  placeholder="Select time"
                  onChange={v => { setEndTime(v); setErrors(p => ({ ...p, time: '' })) }}
                />
              </div>
            </div>
            {errors.date && <p className="ce-error">{errors.date}</p>}
            {errors.time && <p className="ce-error">{errors.time}</p>}

            <div className="ce-field">
              <label htmlFor="ce-location" className="ce-label">Location{req}</label>
              <div className="ce-control">
                <MapPin size={16} className="ce-icon" aria-hidden="true" />
                <input
                  id="ce-location"
                  name="location"
                  className="ce-input"
                  placeholder="Search for a location (e.g. Block A, Central Quad)"
                  value={location}
                  aria-required="true"
                  aria-invalid={Boolean(errors.location) || undefined}
                  aria-describedby={errors.location ? 'ce-location-err' : undefined}
                  onChange={e => { setLocation(e.target.value); setErrors(p => ({ ...p, location: '' })) }}
                />
              </div>
              {errors.location && <p id="ce-location-err" className="ce-error">{errors.location}</p>}
            </div>
          </section>

          {/* 3. Event image */}
          <section className="ce-card" aria-labelledby="ce-h3">
            <div className="ce-card-head">
              <span className="ce-step" aria-hidden="true">3</span>
              <div>
                <h2 id="ce-h3" className="ce-card-title">Event image</h2>
                <p className="ce-card-sub">Add a cover image to make your event stand out.</p>
              </div>
            </div>

            <label className="ce-drop">
              <Upload size={20} className="text-brand-primary" aria-hidden="true" />
              <span className="ce-drop-title">Upload a cover image</span>
              <span className="ce-hint">Recommended size: 1280 × 720 (16:9) · JPG, PNG up to 5MB</span>
              <input
                id="ce-cover-input"
                type="file"
                accept="image/*"
                name="coverImage"
                aria-label="Upload cover image"
                className="ce-sr-only"
                onChange={handleImageFile}
              />
            </label>

            <div className="ce-thumbs">
              <label htmlFor="ce-cover-input" className="ce-thumb ce-thumb-add" aria-label="Upload another image" title="Upload image">
                <Plus size={18} aria-hidden="true" />
              </label>
              {presetCovers.map((url, i) => (
                <button
                  key={url}
                  type="button"
                  className="ce-thumb"
                  aria-pressed={coverImage === url}
                  aria-label={`Use preset cover ${i + 1}`}
                  onClick={() => setCoverImage(url)}
                >
                  <img src={url} alt="" onError={imgFallback} />
                </button>
              ))}
            </div>

            {coverImage && (
              <button type="button" className="ce-link-btn" onClick={() => setCoverImage('')}>
                <X size={14} aria-hidden="true" /> Remove cover
              </button>
            )}
            {errors.cover && <p className="ce-error">{errors.cover}</p>}
          </section>

          {/* 4. Additional details */}
          <section className="ce-card" aria-labelledby="ce-h4">
            <div className="ce-card-head">
              <span className="ce-step" aria-hidden="true">4</span>
              <div>
                <h2 id="ce-h4" className="ce-card-title">Additional details</h2>
                <p className="ce-card-sub">Help attendees know more about your event.</p>
              </div>
            </div>

            <div className="ce-field">
              <label htmlFor="ce-tags" className="ce-label">Tags (comma-separated)</label>
              <div className="ce-control">
                <Tag size={16} className="ce-icon" aria-hidden="true" />
                <input
                  id="ce-tags"
                  name="tags"
                  className="ce-input"
                  placeholder="e.g. Tech, Networking, Free Food"
                  value={tags}
                  onChange={e => setTags(e.target.value)}
                />
              </div>
            </div>

            <div className="ce-row-2">
              <div className="ce-toggle">
                <div>
                  <p id="ce-free-label" className="ce-toggle-title">Free event</p>
                  <p className="ce-hint">No payment required</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isFree}
                  aria-labelledby="ce-free-label"
                  className="ce-switch"
                  onClick={() => setPrice(isFree ? '' : 'Free')}
                />
              </div>

              <div className="ce-field">
                <label htmlFor="ce-capacity" className="ce-label">Capacity (max attendees){req}</label>
                <div className="ce-control">
                  <Users size={16} className="ce-icon" aria-hidden="true" />
                  <input
                    id="ce-capacity"
                    name="capacity"
                    className="ce-input"
                    placeholder="e.g. 100"
                    value={capacity}
                    aria-required="true"
                    aria-invalid={Boolean(errors.capacity) || undefined}
                    onChange={e => { setCapacity(e.target.value); setErrors(p => ({ ...p, capacity: '', capacityUpgrade: false })) }}
                  />
                </div>
                {Number.isFinite(capLimit) && <p className="ce-hint">Up to {formatLimit(capLimit)} on your {plan.name} plan</p>}
                {errors.capacity && <p className="ce-error">{errors.capacity}</p>}
                {errors.capacityUpgrade && (
                  <UpgradePrompt limit="registrationsPerEvent" value={Number(capacity)}>
                    Need a bigger event? Raise the capacity limit.
                  </UpgradePrompt>
                )}
              </div>
            </div>

            {!isFree && (
              <div className="ce-field">
                <label htmlFor="ce-price" className="ce-label">Price</label>
                <div className="ce-control">
                  <Tag size={16} className="ce-icon" aria-hidden="true" />
                  <input
                    id="ce-price"
                    name="price"
                    className="ce-input"
                    placeholder="₹50 / ₹200"
                    value={price}
                    onChange={e => setPrice(e.target.value)}
                  />
                </div>
              </div>
            )}
          </section>
        </form>

        <aside className="ce-aside" aria-label="Event preview and actions">
          <section className="ce-card ce-preview" aria-labelledby="ce-preview-h">
            <div className="ce-card-head ce-preview-head">
              <Eye size={18} className="text-text-secondary" aria-hidden="true" />
              <h2 id="ce-preview-h" className="ce-card-title">Event preview</h2>
            </div>
            <div className="ce-preview-media">
              {coverImage
                ? <img key={coverImage} className="ce-preview-img" src={coverImage} alt="Cover preview" onError={imgFallback} />
                : (
                  <div className="ce-preview-img ce-preview-empty">
                    <span className="ce-preview-empty-icon"><CalendarDays size={22} aria-hidden="true" /></span>
                    <p className="ce-preview-empty-title">Your cover image will appear here</p>
                    <p className="ce-preview-empty-sub">Upload one or pick a preset in “Event image”.</p>
                  </div>
                )}
            </div>
            <div className="ce-preview-body">
              <div className="ce-chips">
                <span className="ce-chip ce-chip-cat">{category}</span>
                {isFree && <span className="ce-chip ce-chip-free">Free</span>}
              </div>
              <p className="ce-preview-title">{title.trim() || 'Your Event Title'}</p>
              <div className="flex flex-col gap-sm">
                <p className="ce-meta"><CalendarDays size={16} aria-hidden="true" />{[date, time].filter(Boolean).join(' · ') || 'Date - Time'}</p>
                <p className="ce-meta"><MapPin size={16} aria-hidden="true" />{location.trim() || 'Location'}</p>
                <p className="ce-meta"><Users size={16} aria-hidden="true" />{existing?.registered ?? 0} registered</p>
              </div>
              <div className="ce-clamp">
                {description.trim() ? richText(description) : 'Your event description will appear here. This is a preview of how your event will look to students.'}
              </div>
            </div>
          </section>

          <section className="ce-card" aria-labelledby="ce-tips-h">
            <div className="ce-card-head">
              <Lightbulb size={16} className="text-brand-primary" aria-hidden="true" />
              <h2 id="ce-tips-h" className="ce-card-title">Tips for a great event</h2>
              <button
                type="button"
                className="ce-icon-btn"
                aria-expanded={tipsOpen}
                aria-controls="ce-tips"
                aria-label={tipsOpen ? 'Collapse tips' : 'Expand tips'}
                onClick={() => setTipsOpen(o => !o)}
              >
                {tipsOpen ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
              </button>
            </div>
            {tipsOpen && (
              <ul id="ce-tips" className="ce-tips">
                {[
                  'Use a clear and catchy title',
                  'Add a detailed description',
                  'Choose the right category',
                  'Add an eye-catching cover image',
                  'Include relevant tags',
                  'Double-check date, time and location',
                ].map(t => (
                  <li key={t} className="ce-tip"><CircleCheck size={16} aria-hidden="true" />{t}</li>
                ))}
              </ul>
            )}
          </section>

          <div className="ce-promo">
            <div className="ce-promo-icon"><Megaphone size={18} aria-hidden="true" /></div>
            <div>
              <p className="font-bold" style={{ fontSize: 15 }}>Create. Connect. Celebrate.</p>
              <p style={{ fontSize: 13, opacity: 0.9 }}>Host events, bring people together, and make campus life better.</p>
            </div>
          </div>

          <hr className="ce-divider" />
          <div className="ce-actions">
            <button type="button" className="ce-btn ce-btn-outline" onClick={() => navigate(-1)}>Cancel</button>
            <button type="submit" form="create-event-form" className="ce-btn ce-btn-primary" disabled={submitting}>
              {submitting ? (isEdit ? 'Saving…' : 'Publishing…') : (isEdit ? 'Save changes' : 'Create event')}
              {!submitting && !isEdit && <ArrowRight size={16} aria-hidden="true" />}
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
