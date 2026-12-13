import { useState, useId } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button, Badge } from '@figma/astraui'
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, ChevronDown, User, Mail, GraduationCap, Check, QrCode, ClipboardList, Clock } from 'lucide-react'
import { statusConfig } from '../data/events'
import { getEventCover } from '../utils/eventCover'
import { hasEventPassed, isRegistrationClosed } from '../utils/eventDate'
import { useEvents } from '../context/EventsContext'
import { useAuth } from '../context/AuthContext'
import { useRegistrations } from '../context/RegistrationsContext'
import QRTicketModal from '../components/QRTicketModal'

function generateCode() {
  return 'EVT-' + Math.random().toString(36).toUpperCase().slice(2, 8)
}

function Field({ label, icon: Icon, error, children, id }) {
  return (
    <div className={`rg-field${error ? ' has-error' : ''}`}>
      <label htmlFor={id} className="rg-label">{label}</label>
      <div className="rg-control">
        <Icon size={18} className="rg-control-icon" aria-hidden="true" />
        {children}
      </div>
      {error && <p id={`${id}-error`} className="rg-error">{error}</p>}
    </div>
  )
}

function NativeSelect({ label, value, onChange, options, placeholder, error }) {
  const id = useId()
  return (
    <Field label={label} icon={GraduationCap} error={error} id={id}>
      <select
        id={id}
        name={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rg-input rg-select"
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={16} className="rg-select-chevron" aria-hidden="true" />
    </Field>
  )
}

export default function Register() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { events, incrementRegistered } = useEvents()
  const { user } = useAuth()
  const { addRegistration, registrations } = useRegistrations()
  const event = events.find((e) => e.slug === slug)

  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [year, setYear] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [ticket, setTicket] = useState(null)
  const [errors, setErrors] = useState({})

  if (!event) {
    return (
      <div className="p-2xl flex flex-col items-center justify-center gap-xl h-full">
        <p className="text-heading text-text-secondary">Event not found</p>
        <Button variant="primary" onClick={() => navigate('/events')}>Back to events</Button>
      </div>
    )
  }

  // Started or past events can't be registered; no form, so nothing can be stored.
  if (isRegistrationClosed(event)) {
    return (
      <div className="p-2xl flex flex-col items-center justify-center gap-xl h-full">
        <p className="text-heading text-text-secondary">{hasEventPassed(event) ? 'This event has ended' : 'This event has started'}</p>
        <p className="text-label-sm text-text-secondary">Registration closed when the event started ({event.date}{event.time ? `, ${event.time}` : ''}).</p>
        <Button variant="primary" onClick={() => navigate(`/events/${slug}`)}>Back to event</Button>
      </div>
    )
  }

  const sc = statusConfig[event.status]
  const cover = getEventCover(event)

  const validate = () => {
    const e = {}
    if (!name.trim()) e.name = 'Name is required'
    if (!email.trim() || !email.includes('@')) e.email = 'Valid email required'
    if (!year) e.year = 'Please select your year'
    if (!agreed) e.agreed = 'You must agree to continue'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = (ev) => {
    ev.preventDefault()
    // Checked first: someone who already holds a ticket should hear that, even if the event has since filled up.
    const alreadyRegistered = registrations.some(
      r => r.eventId === event.id && r.userEmail === (user?.email ?? email.trim().toLowerCase())
    )
    if (alreadyRegistered) {
      setErrors(p => ({ ...p, agreed: "You've already registered for this event." }))
      return
    }
    // Covers a form left open until after the event started.
    if (isRegistrationClosed(event)) {
      setErrors(p => ({ ...p, agreed: 'This event has started. Registration is closed.' }))
      return
    }
    // The detail page disables Register for full events; this URL must not bypass that.
    if (event.status === 'full' || event.registered >= event.capacity) {
      setErrors(p => ({ ...p, agreed: 'This event is full.' }))
      return
    }
    if (!validate()) return

    const code = generateCode()

    const newReg = addRegistration({
      eventId: event.id,
      eventSlug: event.slug,
      eventTitle: event.title,
      eventDate: event.date,
      eventTime: event.time,
      eventLocation: event.location,
      eventCoverPhoto: cover,
      eventCategory: event.category,
      eventStatus: event.status,
      ticketCode: code,
      registrantName: name.trim(),
      registrantEmail: email.trim().toLowerCase(),
      userEmail: user?.email ?? email.trim().toLowerCase(),
      userRole: user?.role ?? 'student',
      attended: false,
    })

    if (!newReg) {
      setErrors(p => ({ ...p, agreed: 'This event has started. Registration is closed.' }))
      return
    }
    incrementRegistered(event.id)

    setTicket({ code, id: newReg.id })
  }

  return (
    <>
      <div className="rg-page p-2xl">
        {/* Ambient glow from the event cover, continuing the event detail page. */}
        <div className="rg-ambient" aria-hidden="true">
          <img src={cover} alt="" />
        </div>

        <div className="rg-top">
          <button type="button" className="rg-back" onClick={() => navigate(`/events/${slug}`)}>
            <ArrowLeft size={16} />
            <span>Back to event</span>
          </button>

          <ol className="rg-steps" aria-label="Registration steps">
            <li className="rg-step is-active" aria-current="step">
              <span className="rg-step-dot">1</span><span className="rg-step-label">Details</span>
            </li>
            <li className="rg-step-line" aria-hidden="true" />
            <li className="rg-step">
              <span className="rg-step-dot">2</span><span className="rg-step-label">Confirm</span>
            </li>
            <li className="rg-step-line" aria-hidden="true" />
            <li className="rg-step">
              <span className="rg-step-dot">3</span><span className="rg-step-label">QR ticket</span>
            </li>
          </ol>
        </div>

        <div className="rg-layout">
          <div className="rg-main">
            <header className="animate-fade-up">
              <h1 className="act-h1">Register for <span className="act-accent">event</span></h1>
              <p className="act-subtitle">Fill in your details — you'll get a QR ticket immediately.</p>
            </header>

            <form onSubmit={handleSubmit} className="rg-form">
              <section className="rg-card animate-fade-up delay-100">
                <h2 className="rg-card-title">
                  <span className="rg-card-tile"><ClipboardList size={18} /></span>
                  Your details
                </h2>

                <div className="rg-fields">
                  <Field label="Full name" icon={User} error={errors.name} id="fullName">
                    <input
                      id="fullName"
                      name="fullName"
                      autoComplete="name"
                      placeholder="e.g. Sarah Ahmed"
                      className="rg-input"
                      value={name}
                      aria-invalid={!!errors.name}
                      aria-describedby={errors.name ? 'fullName-error' : undefined}
                      onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: '' })) }}
                    />
                  </Field>

                  <Field label="University email" icon={Mail} error={errors.email} id="email">
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@university.edu.in"
                      className="rg-input"
                      value={email}
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? 'email-error' : undefined}
                      onChange={(e) => { setEmail(e.target.value); setErrors((p) => ({ ...p, email: '' })) }}
                    />
                  </Field>

                  <NativeSelect
                    label="Year of study"
                    value={year}
                    error={errors.year}
                    onChange={(v) => { setYear(v); setErrors((p) => ({ ...p, year: '' })) }}
                    placeholder="Select your year"
                    options={[
                      { value: '1', label: '1st Year' },
                      { value: '2', label: '2nd Year' },
                      { value: '3', label: '3rd Year' },
                      { value: '4', label: '4th Year' },
                      { value: 'pg', label: 'Postgraduate' },
                    ]}
                  />
                </div>

                <div className="rg-divider" />

                <label className={`rg-terms${agreed ? ' is-checked' : ''}`}>
                  <input
                    type="checkbox"
                    className="rg-terms-input"
                    checked={agreed}
                    aria-invalid={!!errors.agreed}
                    aria-describedby={errors.agreed ? 'terms-error' : undefined}
                    onChange={(e) => setAgreed(e.target.checked)}
                  />
                  <span className="rg-check" aria-hidden="true"><Check size={14} strokeWidth={3} /></span>
                  <span className="rg-terms-body">
                    <span className="rg-terms-title">I agree to the event terms</span>
                    <span className="rg-terms-desc">By registering you agree to the organiser's terms and the Evently code of conduct.</span>
                  </span>
                </label>
                {errors.agreed && <p id="terms-error" className="rg-error rg-error-box">{errors.agreed}</p>}
              </section>

              <div className="rg-actions animate-fade-up delay-200">
                <div className="rg-actions-btns">
                  <button type="button" className="rg-btn-ghost" onClick={() => navigate(`/events/${slug}`)}>
                    Cancel
                  </button>
                  <button type="submit" className="rg-cta">
                    Register — get QR ticket <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            </form>
          </div>

          <aside className="rg-side animate-fade-up delay-100">
            <div className="rg-summary">
              <div className="rg-cover">
                <img src={cover} alt={event.title} />
                <div className="rg-cover-overlay">
                  <div className="rg-badges">
                    <Badge label={sc.label} variant={sc.variant} />
                    <Badge label={event.category} variant="secondary" />
                  </div>
                </div>
              </div>
              <div className="rg-summary-body">
                <span className="rg-eyebrow">You're registering for</span>
                <h3 className="rg-summary-title">{event.title}</h3>
                <ul className="rg-facts">
                  <li>
                    <span className="rg-tile"><CalendarDays size={18} /></span>
                    <span>
                      <span className="rg-fact">{event.date}</span>
                      {event.time && <span className="rg-fact-sub"><Clock size={12} /> {event.time}</span>}
                    </span>
                  </li>
                  <li>
                    <span className="rg-tile"><MapPin size={18} /></span>
                    <span className="rg-fact">{event.location}</span>
                  </li>
                </ul>
                <div className="rg-hint">
                  <span className="rg-hint-icon"><QrCode size={22} /></span>
                  <p>
                    <strong>Instant QR ticket</strong>
                    You'll get a QR ticket in a popup right after registering.
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {ticket && (
        <QRTicketModal
          event={event}
          ticketCode={ticket.code}
          registrantName={name}
          registrationId={ticket.id}
          registrantEmail={email.trim().toLowerCase()}
          onClose={() => { setTicket(null); navigate('/registrations') }}
        />
      )}
    </>
  )
}
