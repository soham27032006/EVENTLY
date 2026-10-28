import { useState, useId } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button, Checkbox, Badge, ButtonGroup } from '@figma/astraui'
import { InputField } from '../components/fields'
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, CheckCircle2, ChevronDown } from 'lucide-react'
import { statusConfig } from '../data/events'
import { getEventCover } from '../utils/eventCover'
import { hasEventPassed } from '../utils/eventDate'
import { useEvents } from '../context/EventsContext'
import { useAuth } from '../context/AuthContext'
import { useRegistrations } from '../context/RegistrationsContext'
import QRTicketModal from '../components/QRTicketModal'

function generateCode() {
  return 'EVT-' + Math.random().toString(36).toUpperCase().slice(2, 8)
}

function NativeSelect({ label, value, onChange, options, placeholder }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-sm">
      <label htmlFor={id} className="text-label-sm text-text-primary font-semibold">{label}</label>
      <div className="relative">
        <select
          id={id}
          name={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-corner-md border border-border-primary text-label-sm text-text-primary bg-input-bg px-lg py-md pr-2xl focus:outline-none focus:border-border-selected transition-colors cursor-pointer"
          style={{ lineHeight: 1.4 }}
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
        <ChevronDown
          size={14}
          className="absolute right-lg top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
        />
      </div>
    </div>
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

  // Past events can't be registered; no form, so nothing can be stored.
  if (hasEventPassed(event)) {
    return (
      <div className="p-2xl flex flex-col items-center justify-center gap-xl h-full">
        <p className="text-heading text-text-secondary">This event has ended</p>
        <p className="text-label-sm text-text-secondary">Registration closed after {event.date}.</p>
        <Button variant="primary" onClick={() => navigate(`/events/${slug}`)}>Back to event</Button>
      </div>
    )
  }

  const sc = statusConfig[event.status]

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
    // Covers a form left open until after the event day ended.
    if (hasEventPassed(event)) {
      setErrors(p => ({ ...p, agreed: 'This event has ended. Registration is closed.' }))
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
      eventCoverPhoto: getEventCover(event),
      eventCategory: event.category,
      eventStatus: event.status,
      ticketCode: code,
      registrantName: name.trim(),
      registrantEmail: email.trim().toLowerCase(),
      userEmail: user?.email ?? email.trim().toLowerCase(),
      userRole: user?.role ?? 'student',
      attended: false,
    })

    incrementRegistered(event.id)

    setTicket({ code, id: newReg.id })
  }

  return (
    <>
      <div className="p-2xl">
        <button
          className="flex items-center gap-sm text-text-secondary hover:text-text-primary transition-colors mb-xl"
          onClick={() => navigate(`/events/${slug}`)}
        >
          <ArrowLeft size={16} />
          <span className="text-label-sm">Back to event</span>
        </button>

        {/* Left-aligned like the event detail page instead of a centred column,
            so the back link and the form share one edge. */}
        <div className="register-layout grid gap-2xl" style={{ maxWidth: 1480 }}>
          <div className="flex flex-col gap-xl">
            <div className="animate-fade-up">
              <h1 className="text-title text-text-primary">Register for event</h1>
              <p className="text-label-sm text-text-secondary mt-xs">
                Fill in your details — you'll get a QR ticket immediately.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-xl">
              <div className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-lg animate-fade-up delay-100">
                <h2 className="text-label text-text-primary font-semibold">Your details</h2>
                <InputField
                  label="Full name"
                  id="fullName"
                  name="fullName"
                  autoComplete="name"
                  placeholder="e.g. Sarah Ahmed"
                  value={name}
                  onChange={(v) => { setName(v); setErrors((p) => ({ ...p, name: '' })) }}
                />
                {errors.name && <p className="text-label-sm text-danger -mt-md">{errors.name}</p>}

                <InputField
                  label="University email"
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@university.edu.in"
                  value={email}
                  onChange={(v) => { setEmail(v); setErrors((p) => ({ ...p, email: '' })) }}
                />
                {errors.email && <p className="text-label-sm text-danger -mt-md">{errors.email}</p>}

                <NativeSelect
                  label="Year of study"
                  value={year}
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
                {errors.year && <p className="text-label-sm text-danger -mt-md">{errors.year}</p>}
              </div>

              <div className="bg-surface-bg rounded-corner-lg p-xl animate-fade-up delay-200">
                <Checkbox
                  label="I agree to the event terms"
                  description="By registering you agree to the organiser's terms and the Evently code of conduct."
                  defaultChecked={agreed}
                  onChange={setAgreed}
                />
                {errors.agreed && <p className="text-label-sm text-danger mt-sm">{errors.agreed}</p>}
              </div>

              <div className="animate-fade-up delay-400">
                <ButtonGroup align="end" className="flex-wrap">
                  <Button variant="neutral" type="button" onClick={() => navigate(`/events/${slug}`)}>
                    Cancel
                  </Button>
                  <Button variant="primary" type="submit" iconEnd={<ArrowRight size={16} />}>
                    Register — get QR ticket
                  </Button>
                </ButtonGroup>
              </div>
            </form>
          </div>

          <div className="animate-fade-up delay-100">
            <div className="bg-surface-bg rounded-corner-lg overflow-hidden border border-border-primary sticky top-2xl">
              <div className="relative overflow-hidden" style={{ aspectRatio: '4/3' }}>
                <img src={getEventCover(event)} alt={event.title} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </div>
              <div className="p-xl flex flex-col gap-lg">
                <div className="flex gap-xs flex-wrap">
                  <Badge label={sc.label} variant={sc.variant} />
                  <Badge label={event.category} variant="secondary" />
                </div>
                <h3 className="text-label text-text-primary font-semibold">{event.title}</h3>
                <div className="flex flex-col gap-xs">
                  <div className="flex items-center gap-xs text-video-title text-text-secondary">
                    <CalendarDays size={12} /> <span>{event.date}</span>
                  </div>
                  <div className="flex items-center gap-xs text-video-title text-text-secondary">
                    <MapPin size={12} /> <span>{event.location}</span>
                  </div>
                </div>
                <div className="bg-brand-tertiary rounded-corner-md p-lg flex items-start gap-md">
                  <CheckCircle2 size={16} className="text-brand-primary mt-xs flex-shrink-0" />
                  <p className="text-video-title text-text-secondary">
                    You'll get a QR ticket in a popup right after registering.
                  </p>
                </div>
              </div>
            </div>
          </div>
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
