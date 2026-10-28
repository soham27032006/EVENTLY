import { useState, useId } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Badge } from '@figma/astraui'
import { InputField, TextareaField } from '../components/fields'
import AnalogTimePicker, { parseTime } from '../components/AnalogTimePicker'
import { ArrowLeft, ChevronDown, CalendarDays, Save, ImagePlus, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useEvents } from '../context/EventsContext'
import { usePlan } from '../context/SubscriptionContext'
import { UpgradePrompt } from '../components/PlanGate'
import { countActiveEvents, isActiveEvent, formatLimit } from '../utils/subscription'
import { CATEGORIES } from '../data/events'

const CATEGORY_COVERS = {
  Music:  'https://images.unsplash.com/photo-1501386761578-eaa54b0de7a0?w=1200&q=85',
  Tech:   'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&q=85',
  Arts:   'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=85',
  Sports: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&q=85',
  Social: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&q=85',
  Food:   'https://images.unsplash.com/photo-1555244162-803834f70033?w=1200&q=85',
  All:    'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&q=85',
}

function NativeSelect({ label, value, options, onChange }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-xs">
      <label htmlFor={id} className="text-label-sm text-text-primary font-medium">{label}</label>
      <div className="relative">
        <select
          id={id}
          name={id}
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-full rounded-corner-md px-md py-sm pr-10 text-label-sm text-text-primary appearance-none"
          style={{
            background: 'var(--surface-bg)',
            border: '1px solid var(--border-primary)',
            outline: 'none',
          }}
        >
          {options.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <ChevronDown
          size={14}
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

function DateField({ label, value, onChange, min }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-xs">
      <label htmlFor={id} className="text-label-sm text-text-primary font-medium">{label}</label>
      <input
        id={id}
        name={id}
        type="date"
        value={value}
        min={min}
        onChange={e => onChange(e.target.value)}
        className="w-full rounded-corner-md px-md py-sm text-label-sm text-text-primary"
        style={{
          background: 'var(--surface-bg)',
          border: '1px solid var(--border-primary)',
          outline: 'none',
          colorScheme: 'dark',
        }}
      />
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

  return (
    <div className="p-2xl max-w-3xl mx-auto flex flex-col gap-xl animate-fade-up">
      <div className="flex items-center gap-lg">
        <button
          className="flex items-center gap-sm text-text-secondary hover:text-text-primary transition-colors"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={16} />
          <span className="text-label-sm">Back</span>
        </button>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-sm mb-xs">
            <div className="rounded-corner-sm p-sm" style={{ background: 'var(--brand-tertiary)' }}>
              <CalendarDays size={16} className="text-brand-primary" />
            </div>
            <span className="text-label-sm text-text-secondary">{isEdit ? 'Edit event' : 'New event'}</span>
          </div>
          <h1 className="text-title text-text-primary">{isEdit ? 'Edit event details' : 'Create a new event'}</h1>
        </div>
        {saved && <Badge label="Saved!" variant="success" />}
      </div>

      {(atEventLimit || limitNote) && (
        <UpgradePrompt limit="activeEvents" value={activeCount + 1}>
          {plan.name} plan: up to {formatLimit(eventLimit)} active {eventLimit === 1 ? 'event' : 'events'}. You have {activeCount}.
          Cancel or finish an event, or upgrade to publish more.
        </UpgradePrompt>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-xl">
        <div className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-lg">
          <h2 className="text-label text-text-primary font-semibold">Basic information</h2>

          <div className="flex flex-col gap-xs">
            <InputField
              label="Event title"
              placeholder="e.g. Annual Tech Symposium"
              value={title}
              onChange={v => { setTitle(v); setErrors(p => ({ ...p, title: '' })) }}
            />
            {errors.title && <p className="text-video-title text-danger">{errors.title}</p>}
          </div>

          <NativeSelect
            label="Category"
            value={category}
            options={CATEGORIES.filter(c => c !== 'All').map(c => ({ value: c, label: c }))}
            onChange={setCategory}
          />

          <div className="flex flex-col gap-xs">
            <TextareaField
              label="Description"
              placeholder="What should attendees expect? Include agenda, speakers, requirements…"
              value={description}
              rows={4}
              onChange={v => { setDescription(v); setErrors(p => ({ ...p, description: '' })) }}
            />
            {errors.description && <p className="text-video-title text-danger">{errors.description}</p>}
          </div>

          <InputField
            label="Tags (comma-separated)"
            placeholder="e.g. Tech, Networking, Free Food"
            value={tags}
            onChange={setTags}
          />

          <div className="flex flex-col gap-xs">
            <span className="text-label-sm text-text-primary font-medium">Cover image</span>
            {coverImage ? (
              <div className="relative rounded-corner-md overflow-hidden" style={{ border: '1px solid var(--border-primary)' }}>
                <img src={coverImage} alt="Cover preview" className="w-full object-cover block" style={{ aspectRatio: '16/9' }} />
                <button
                  type="button"
                  onClick={() => setCoverImage('')}
                  aria-label="Remove image"
                  className="absolute flex items-center justify-center rounded-full"
                  style={{ top: 8, right: 8, width: 28, height: 28, background: 'var(--surface-bg)', border: '1px solid var(--border-primary)' }}
                >
                  <X size={14} className="text-text-primary" />
                </button>
              </div>
            ) : (
              <label
                className="flex flex-col items-center justify-center gap-sm rounded-corner-md cursor-pointer py-xl text-text-secondary hover:text-text-primary transition-colors"
                style={{ border: '1px dashed var(--border-primary)', background: 'var(--brand-tertiary)' }}
              >
                <ImagePlus size={20} className="text-brand-primary" />
                <span className="text-label-sm">Upload cover image from file</span>
                <span className="text-video-title text-text-tertiary">PNG or JPG · optional (category image used if empty)</span>
                <input
                  type="file"
                  accept="image/*"
                  name="coverImage"
                  aria-label="Upload cover image"
                  className="hidden"
                  onChange={handleImageFile}
                />
              </label>
            )}
            {errors.cover && <p className="text-video-title text-danger">{errors.cover}</p>}
          </div>
        </div>

        <div className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-lg">
          <h2 className="text-label text-text-primary font-semibold">Schedule & venue</h2>

          <div className="grid gap-lg" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div>
              <DateField
                label="Date"
                value={dateISO}
                min={isEdit ? undefined : new Date().toISOString().slice(0, 10)}
                onChange={v => { setDateISO(v); setErrors(p => ({ ...p, date: '' })) }}
              />
              {errors.date && <p className="text-video-title text-danger mt-xs">{errors.date}</p>}
            </div>
            <div>
              <div className="grid gap-md" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <AnalogTimePicker
                  label="Starts"
                  value={startTime}
                  placeholder="6:00 PM"
                  onChange={v => { setStartTime(v); setErrors(p => ({ ...p, time: '' })) }}
                />
                <AnalogTimePicker
                  label="Ends"
                  value={endTime}
                  placeholder="9:00 PM"
                  onChange={v => { setEndTime(v); setErrors(p => ({ ...p, time: '' })) }}
                />
              </div>
              {errors.time && <p className="text-video-title text-danger mt-xs">{errors.time}</p>}
            </div>
          </div>

          <div className="flex flex-col gap-xs">
            <InputField
              label="Location / Venue"
              placeholder="e.g. Auditorium, Block A"
              value={location}
              onChange={v => { setLocation(v); setErrors(p => ({ ...p, location: '' })) }}
            />
            {errors.location && <p className="text-video-title text-danger">{errors.location}</p>}
          </div>
        </div>

        <div className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-lg">
          <h2 className="text-label text-text-primary font-semibold">Capacity & pricing</h2>

          <div className="grid gap-lg" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div>
              <InputField
                label="Capacity (max attendees)"
                placeholder="e.g. 100"
                value={capacity}
                description={Number.isFinite(capLimit) ? `Up to ${formatLimit(capLimit)} on your ${plan.name} plan` : undefined}
                onChange={v => { setCapacity(v); setErrors(p => ({ ...p, capacity: '', capacityUpgrade: false })) }}
              />
              {errors.capacity && <p className="text-video-title text-danger mt-xs">{errors.capacity}</p>}
              {errors.capacityUpgrade && (
                <div className="mt-xs">
                  <UpgradePrompt limit="registrationsPerEvent" value={Number(capacity)}>
                    Need a bigger event? Raise the capacity limit.
                  </UpgradePrompt>
                </div>
              )}
            </div>
            <InputField
              label="Price"
              placeholder="Free / ₹50 / ₹200"
              value={price}
              onChange={setPrice}
            />
          </div>
        </div>

        <div className="flex gap-md justify-end">
          <button
            type="button"
            className="text-label-sm text-text-secondary hover:text-text-primary transition-colors px-lg py-sm"
            onClick={() => navigate(-1)}
          >
            Cancel
          </button>
          <Button variant="primary" iconStart={<Save size={16} />} disabled={submitting}>
            {submitting ? (isEdit ? 'Saving…' : 'Publishing…') : (isEdit ? 'Save changes' : 'Publish event')}
          </Button>
        </div>
      </form>
    </div>
  )
}
