import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../services/api.js'
import { validateRegistration } from '../../lib/validators.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import './RegisterPage.css'

function Field({ label, id, error, children }) {
  return (
    <div className={`rp-field${error ? ' rp-field--error' : ''}`}>
      <label className="rp-label" htmlFor={id}>{label}</label>
      {children}
      {error && <span className="rp-err" id={`${id}-err`} role="alert">{error}</span>}
    </div>
  )
}

function CapacityMeter({ registered, capacity }) {
  const pct = capacity > 0 ? Math.min(100, Math.round((registered / capacity) * 100)) : 0
  return (
    <div>
      <div className="rp-cap-track">
        <div className="rp-cap-fill" style={{ width: `${pct}%` }} />
      </div>
      <p className="rp-cap-label">{registered} of {capacity} spots filled</p>
    </div>
  )
}

export default function RegisterPage() {
  const { slug } = useParams()
  const { user, isLoggedIn } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [event, setEvent]       = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [loading, setLoading]   = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [success, setSuccess]   = useState(null) // registration object

  const [form, setForm] = useState({ fullName: '', email: '', phone: '', organization: '', yearOrDesignation: '', termsAccepted: false })
  const [touched, setTouched] = useState({})
  const [errors, setErrors]   = useState({})
  const firstErrRef = useRef(null)

  if (!isLoggedIn) {
    return <Navigate to={`/login?return=/events/${slug}/register`} replace />
  }

  useEffect(() => {
    api.events.get(slug).then((res) => {
      if (res.error) { setNotFound(true); setLoading(false); return }
      const ev = res.data
      setEvent(ev)
      // guard: closed or not published
      const closed = ev.status !== 'published' || new Date(ev.registrationClosesAt) < new Date()
      if (closed) { toast({ message: 'Registration for this event is closed.' }); navigate(`/events/${slug}`); return }
      // guard: already registered
      api.registrations.listByUser(user.id).then((r) => {
        if (!r.error) {
          const existing = r.data.find((reg) => reg.eventId === ev.id && reg.status !== 'cancelled')
          if (existing) { toast({ message: "You're already registered for this event." }); navigate(`/events/${slug}`); return }
        }
      })
      // prefill
      setForm((f) => ({ ...f, fullName: user.name || '', email: user.email || '' }))
      setLoading(false)
    })
  }, [slug, user?.id])

  function change(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => { const n = {...e}; delete n[key]; return n })
  }

  function blur(key) {
    setTouched((t) => ({ ...t, [key]: true }))
    const { errors: all } = validateRegistration({ ...form, [key]: form[key] })
    if (all[key]) setErrors((e) => ({ ...e, [key]: all[key] }))
  }

  async function submit(e) {
    e.preventDefault()
    const { valid, errors: all } = validateRegistration(form)
    setTouched({ fullName: true, email: true, phone: true, organization: true, yearOrDesignation: true, termsAccepted: true })
    setErrors(all)
    if (!valid) {
      setTimeout(() => firstErrRef.current?.focus(), 50)
      return
    }
    setSubmitting(true)
    setApiError(null)
    const res = await api.registrations.create(event.id, { ...form, userId: user.id })
    setSubmitting(false)
    if (res.error) { setApiError(res.error.message); if (res.error.field) setErrors(res.error.field); return }
    setSuccess(res.data)
  }

  if (notFound) return <div className="page rp-state"><h2>Event not found</h2><Link to="/events">Browse events</Link></div>
  if (loading)  return <div className="page rp-state"><p className="rp-loading">Loading…</p></div>
  if (!event)   return null

  const isFull = event.registeredCount >= event.capacity
  const fmtDate = new Date(event.startsAt).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })
  const fmtTime = new Date(event.startsAt).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })

  return (
    <div className="page rp">
      <div className="rp-layout">
        {/* form column */}
        <div className="rp-form-col">
          <div className="rp-heading-row">
            <Link to={`/events/${slug}`} className="rp-back">← Back to event</Link>
            <h1 className="rp-heading">Register</h1>
          </div>

          {apiError && <div className="rp-api-error" role="alert">{apiError}</div>}

          {isFull && (
            <div className="rp-waitlist-notice">
              This event is full. You'll be added to the waitlist and notified if a spot opens.
            </div>
          )}

          <form onSubmit={submit} noValidate>
            <Field label="Full name" id="fullName" error={touched.fullName && errors.fullName}>
              <input
                id="fullName"
                ref={errors.fullName ? firstErrRef : null}
                className="inp"
                type="text"
                value={form.fullName}
                onChange={(e) => change('fullName', e.target.value)}
                onBlur={() => blur('fullName')}
                aria-describedby={errors.fullName ? 'fullName-err' : undefined}
                aria-invalid={!!(touched.fullName && errors.fullName)}
              />
            </Field>
            <Field label="Email" id="email" error={touched.email && errors.email}>
              <input
                id="email"
                className="inp"
                type="email"
                value={form.email}
                onChange={(e) => change('email', e.target.value)}
                onBlur={() => blur('email')}
                aria-describedby={errors.email ? 'email-err' : undefined}
                aria-invalid={!!(touched.email && errors.email)}
              />
            </Field>
            <Field label="Phone" id="phone" error={touched.phone && errors.phone}>
              <input
                id="phone"
                className="inp"
                type="tel"
                value={form.phone}
                onChange={(e) => change('phone', e.target.value)}
                onBlur={() => blur('phone')}
                aria-describedby={errors.phone ? 'phone-err' : undefined}
                aria-invalid={!!(touched.phone && errors.phone)}
                placeholder="10-digit number"
              />
            </Field>
            <Field label="Organization or college" id="organization" error={touched.organization && errors.organization}>
              <input
                id="organization"
                className="inp"
                type="text"
                value={form.organization}
                onChange={(e) => change('organization', e.target.value)}
                onBlur={() => blur('organization')}
                aria-describedby={errors.organization ? 'organization-err' : undefined}
                aria-invalid={!!(touched.organization && errors.organization)}
              />
            </Field>
            <Field label="Year or designation" id="yearOrDesignation" error={touched.yearOrDesignation && errors.yearOrDesignation}>
              <input
                id="yearOrDesignation"
                className="inp"
                type="text"
                value={form.yearOrDesignation}
                onChange={(e) => change('yearOrDesignation', e.target.value)}
                onBlur={() => blur('yearOrDesignation')}
                aria-describedby={errors.yearOrDesignation ? 'yearOrDesignation-err' : undefined}
                aria-invalid={!!(touched.yearOrDesignation && errors.yearOrDesignation)}
                placeholder="e.g. 3rd Year B.Tech"
              />
            </Field>

            <div className={`rp-terms${touched.termsAccepted && errors.termsAccepted ? ' rp-field--error' : ''}`}>
              <label className="rp-terms-label">
                <input
                  type="checkbox"
                  checked={form.termsAccepted}
                  onChange={(e) => change('termsAccepted', e.target.checked)}
                  onBlur={() => blur('termsAccepted')}
                  aria-describedby={errors.termsAccepted ? 'termsAccepted-err' : undefined}
                  aria-invalid={!!(touched.termsAccepted && errors.termsAccepted)}
                />
                I understand this registration is for a college event and my details will be shared with the organizer.
              </label>
              {touched.termsAccepted && errors.termsAccepted && (
                <span className="rp-err" id="termsAccepted-err" role="alert">{errors.termsAccepted}</span>
              )}
            </div>

            <button type="submit" className="btn btn--primary rp-submit" disabled={submitting}>
              {submitting ? 'Registering…' : isFull ? 'Join waitlist' : 'Register'}
            </button>
          </form>
        </div>

        {/* aside */}
        <aside className="rp-aside">
          {event.coverImageUrl && <img src={event.coverImageUrl} alt="" className="rp-aside-img" />}
          <h2 className="rp-aside-title">{event.title}</h2>
          <p className="rp-aside-meta">{fmtDate} · {fmtTime}</p>
          {event.venue?.name && <p className="rp-aside-meta">{event.venue.name}</p>}
          <CapacityMeter registered={event.registeredCount} capacity={event.capacity} />
        </aside>
      </div>

      {/* success dialog */}
      {success && (
        <div className="dialog-overlay" role="dialog" aria-modal="true" aria-label="Registration successful">
          <div className="dialog rp-success-dialog">
            <div className="rp-success-icon" aria-hidden="true">✓</div>
            <h2 className="dialog__title">You're in!</h2>
            <p className="rp-success-event">{event.title}</p>
            <code className="rp-success-code">{success.ticketCode}</code>
            <div className="dialog__actions">
              <Link to={`/tickets/${success.id}`} className="btn btn--primary">View ticket</Link>
              <Link to={`/events/${slug}`} className="btn btn--ghost">Back to event</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
