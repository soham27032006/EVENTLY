import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { api } from '../../services/api.js'
import { validateEvent, STEP_FIELDS } from '../../lib/validators.js'
import './DashboardPage.css'
import './EventFormPage.css'

const CATEGORIES = ['fest', 'hackathon', 'workshop', 'talk', 'performance', 'culture']
const STEPS = ['Basics', 'Schedule & Venue', 'Review']

const EMPTY_FORM = {
  title: '', summary: '', description: '', category: '',
  startsAt: '', endsAt: '', registrationClosesAt: '',
  capacity: '', coverImageUrl: '',
  venue: { name: '', address: '', city: '' },
}

function fieldError(errors, field) {
  return errors?.[field] || errors?.['venue.name'] && field === 'venue.name' ? errors?.['venue.name'] : null
}

function Field({ label, error, required, children, hint }) {
  return (
    <div className={`form-field${error ? ' form-field--error' : ''}`}>
      <label className="form-field__label">
        {label}
        {required && <span className="form-field__req" aria-hidden="true"> *</span>}
      </label>
      {children}
      {hint && !error && <span className="form-field__hint">{hint}</span>}
      {error && <span className="form-field__err" role="alert">{error}</span>}
    </div>
  )
}

function Step0({ form, onChange, touched, errors }) {
  return (
    <div className="form-step">
      <Field label="Event title" required error={touched.title && errors.title}>
        <input
          className="inp"
          type="text"
          value={form.title}
          maxLength={80}
          placeholder="e.g. Spring Music Fest 2027"
          onChange={(e) => onChange('title', e.target.value)}
          onBlur={() => onChange('_touch', 'title')}
        />
      </Field>

      <Field label="Short summary" required error={touched.summary && errors.summary} hint="Shown on event cards — 160 chars max">
        <textarea
          className="inp inp--area"
          value={form.summary}
          maxLength={160}
          rows={3}
          placeholder="One sentence that sells the event."
          onChange={(e) => onChange('summary', e.target.value)}
          onBlur={() => onChange('_touch', 'summary')}
        />
      </Field>

      <Field label="Category" required error={touched.category && errors.category}>
        <div className="category-grid">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              className={`category-btn${form.category === c ? ' category-btn--active' : ''}`}
              onClick={() => onChange('category', c)}
            >
              {c.charAt(0).toUpperCase() + c.slice(1)}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Description" hint="Optional — supports plain text only">
        <textarea
          className="inp inp--area"
          value={form.description}
          rows={5}
          placeholder="Add details, schedule, speakers…"
          onChange={(e) => onChange('description', e.target.value)}
        />
      </Field>

      <Field label="Cover image URL" hint="Paste a direct image URL (optional)">
        <input
          className="inp"
          type="url"
          value={form.coverImageUrl}
          placeholder="https://…"
          onChange={(e) => onChange('coverImageUrl', e.target.value)}
        />
      </Field>
    </div>
  )
}

function Step1({ form, onChange, touched, errors }) {
  return (
    <div className="form-step">
      <div className="form-row-2">
        <Field label="Starts at" required error={touched.startsAt && errors.startsAt}>
          <input
            className="inp"
            type="datetime-local"
            value={form.startsAt}
            onChange={(e) => onChange('startsAt', e.target.value)}
            onBlur={() => onChange('_touch', 'startsAt')}
          />
        </Field>

        <Field label="Ends at" required error={touched.endsAt && errors.endsAt}>
          <input
            className="inp"
            type="datetime-local"
            value={form.endsAt}
            onChange={(e) => onChange('endsAt', e.target.value)}
            onBlur={() => onChange('_touch', 'endsAt')}
          />
        </Field>
      </div>

      <div className="form-row-2">
        <Field label="Registration closes" required error={touched.registrationClosesAt && errors.registrationClosesAt} hint="Must be at or before start">
          <input
            className="inp"
            type="datetime-local"
            value={form.registrationClosesAt}
            onChange={(e) => onChange('registrationClosesAt', e.target.value)}
            onBlur={() => onChange('_touch', 'registrationClosesAt')}
          />
        </Field>

        <Field label="Capacity" required error={touched.capacity && errors.capacity} hint="Max attendees (1–5000)">
          <input
            className="inp"
            type="number"
            value={form.capacity}
            min={1}
            max={5000}
            placeholder="100"
            onChange={(e) => onChange('capacity', e.target.value)}
            onBlur={() => onChange('_touch', 'capacity')}
          />
        </Field>
      </div>

      <Field label="Venue name" required error={touched['venue.name'] && errors['venue.name']}>
        <input
          className="inp"
          type="text"
          value={form.venue.name}
          placeholder="e.g. Student Commons Hall"
          onChange={(e) => onChange('venue.name', e.target.value)}
          onBlur={() => onChange('_touch', 'venue.name')}
        />
      </Field>

      <div className="form-row-2">
        <Field label="Address" hint="Optional">
          <input
            className="inp"
            type="text"
            value={form.venue.address}
            placeholder="Building / room"
            onChange={(e) => onChange('venue.address', e.target.value)}
          />
        </Field>

        <Field label="City" hint="Optional">
          <input
            className="inp"
            type="text"
            value={form.venue.city}
            placeholder="Mumbai"
            onChange={(e) => onChange('venue.city', e.target.value)}
          />
        </Field>
      </div>
    </div>
  )
}

function fmtDT(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })
}

function Step2({ form }) {
  return (
    <div className="form-step">
      <div className="review-card">
        {form.coverImageUrl && (
          <img src={form.coverImageUrl} alt="Cover" className="review-cover" />
        )}
        <div className="review-body">
          <span className="review-cat">{form.category || '—'}</span>
          <h2 className="review-title">{form.title || 'Untitled event'}</h2>
          <p className="review-summary">{form.summary || '—'}</p>
          <dl className="review-dl">
            <dt>Starts</dt><dd>{fmtDT(form.startsAt)}</dd>
            <dt>Ends</dt><dd>{fmtDT(form.endsAt)}</dd>
            <dt>Reg. closes</dt><dd>{fmtDT(form.registrationClosesAt)}</dd>
            <dt>Capacity</dt><dd>{form.capacity || '—'}</dd>
            <dt>Venue</dt><dd>{[form.venue.name, form.venue.city].filter(Boolean).join(', ') || '—'}</dd>
          </dl>
        </div>
      </div>
      <p className="review-note">
        The event will be saved as a <strong>draft</strong>. You can publish it from My Events once you're ready.
      </p>
    </div>
  )
}

export default function EventFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [step, setStep] = useState(0)
  const [form, setForm] = useState(EMPTY_FORM)
  const [touched, setTouched] = useState({})
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [loadingEdit, setLoadingEdit] = useState(isEdit)
  const dirty = useRef(false)

  // load existing event for edit
  useEffect(() => {
    if (!isEdit) return
    api.events.get(id).then((res) => {
      if (res.error) {
        toast({ message: 'Event not found.', variant: 'error' })
        navigate('/dashboard/events')
        return
      }
      const ev = res.data
      setForm({
        title: ev.title ?? '',
        summary: ev.summary ?? '',
        description: ev.description ?? '',
        category: ev.category ?? '',
        startsAt: ev.startsAt ? ev.startsAt.slice(0, 16) : '',
        endsAt: ev.endsAt ? ev.endsAt.slice(0, 16) : '',
        registrationClosesAt: ev.registrationClosesAt ? ev.registrationClosesAt.slice(0, 16) : '',
        capacity: ev.capacity ?? '',
        coverImageUrl: ev.coverImageUrl ?? '',
        venue: {
          name: ev.venue?.name ?? '',
          address: ev.venue?.address ?? '',
          city: ev.venue?.city ?? '',
        },
      })
      setLoadingEdit(false)
    })
  }, [id, isEdit, navigate, toast])

  // unsaved changes guard
  useEffect(() => {
    function handler(e) {
      if (dirty.current) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [])

  function handleChange(key, value) {
    if (key === '_touch') {
      setTouched((prev) => ({ ...prev, [value]: true }))
      return
    }
    dirty.current = true
    if (key.startsWith('venue.')) {
      const sub = key.slice(6)
      setForm((prev) => ({ ...prev, venue: { ...prev.venue, [sub]: value } }))
    } else {
      setForm((prev) => ({ ...prev, [key]: value }))
    }
    // revalidate field
    setErrors((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  function validateStep(stepIdx) {
    const fields = STEP_FIELDS[stepIdx]
    if (!fields) return true
    const body = { ...form, capacity: form.capacity === '' ? undefined : form.capacity }
    const { errors: all } = validateEvent(body, { isNew: !isEdit })
    const stepErrors = {}
    fields.forEach((f) => { if (all[f]) stepErrors[f] = all[f] })
    setErrors(stepErrors)
    const newTouched = {}
    fields.forEach((f) => { newTouched[f] = true })
    setTouched((prev) => ({ ...prev, ...newTouched }))
    return Object.keys(stepErrors).length === 0
  }

  function handleNext() {
    if (!validateStep(step)) return
    setStep((s) => s + 1)
  }

  function handleBack() {
    setStep((s) => s - 1)
  }

  async function handleSubmit() {
    const body = {
      ...form,
      capacity: Number(form.capacity),
      organizerId: user?.id,
    }
    setSubmitting(true)
    const res = isEdit
      ? await api.events.update(id, body)
      : await api.events.create(body)
    setSubmitting(false)
    if (res.error) {
      if (res.error.field) setErrors(res.error.field)
      toast({ message: res.error.message, variant: 'error' })
      return
    }
    dirty.current = false
    toast({ message: isEdit ? 'Event updated.' : 'Event created as draft.', variant: 'success' })
    navigate('/dashboard/events')
  }

  if (loadingEdit) {
    return (
      <div className="dash-page">
        <div className="efp-loading">Loading event…</div>
      </div>
    )
  }

  return (
    <div className="dash-page">
      <div className="efp-header">
        <button type="button" className="btn btn--quiet btn--sm" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h1 className="efp-title">{isEdit ? 'Edit event' : 'Create event'}</h1>
      </div>

      {/* step indicator */}
      <div className="efp-stepper" aria-label="Form steps">
        {STEPS.map((label, i) => (
          <div key={label} className={`efp-step${i === step ? ' efp-step--active' : i < step ? ' efp-step--done' : ''}`}>
            <div className="efp-step__dot">{i < step ? '✓' : i + 1}</div>
            <span className="efp-step__label">{label}</span>
            {i < STEPS.length - 1 && <div className="efp-step__line" />}
          </div>
        ))}
      </div>

      <div className="efp-body">
        {step === 0 && <Step0 form={form} onChange={handleChange} touched={touched} errors={errors} />}
        {step === 1 && <Step1 form={form} onChange={handleChange} touched={touched} errors={errors} />}
        {step === 2 && <Step2 form={form} />}
      </div>

      <div className="efp-actions">
        {step > 0 && (
          <button type="button" className="btn btn--ghost" onClick={handleBack} disabled={submitting}>
            Back
          </button>
        )}
        <span style={{ flex: 1 }} />
        {step < STEPS.length - 1 ? (
          <button type="button" className="btn btn--primary" onClick={handleNext}>
            Next →
          </button>
        ) : (
          <button type="button" className="btn btn--primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create event'}
          </button>
        )}
      </div>
    </div>
  )
}
