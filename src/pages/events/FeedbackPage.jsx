import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../services/api.js'
import { VALID_FEEDBACK_TAGS } from '../../lib/validators.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import './FeedbackPage.css'

const TAG_LABELS = {
  sessions: 'Sessions', speakers: 'Speakers', venue: 'Venue', food: 'Food',
  organization: 'Organization', timing: 'Timing', crowd: 'Crowd', value: 'Value',
}
const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Loved it']

function StarGroup({ value, onChange, readOnly }) {
  const [hover, setHover] = useState(0)

  function handleKey(e, i) {
    if (e.key === 'ArrowRight' && i < 5) onChange(i + 1)
    else if (e.key === 'ArrowLeft' && i > 1) onChange(i - 1)
    else if (e.key === ' ' || e.key === 'Enter') onChange(i)
  }

  return (
    <div className="fp-star-group" role="radiogroup" aria-label="Rating" aria-required="true">
      {[1,2,3,4,5].map((i) => {
        const filled = readOnly ? i <= value : i <= (hover || value)
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={`${i} of 5 stars`}
            tabIndex={value ? (value === i ? 0 : -1) : (i === 1 ? 0 : -1)}
            className={`fp-star${filled ? ' fp-star--filled' : ''}`}
            onClick={() => !readOnly && onChange(i)}
            onMouseEnter={() => !readOnly && setHover(i)}
            onMouseLeave={() => !readOnly && setHover(0)}
            onKeyDown={(e) => !readOnly && handleKey(e, i)}
            disabled={readOnly}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" width="36" height="36">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                fill={filled ? 'var(--accent)' : 'none'}
                stroke={filled ? 'var(--accent)' : 'var(--line-strong)'}
                strokeWidth="1.5"
              />
            </svg>
          </button>
        )
      })}
    </div>
  )
}

function NpsGroup({ value, onChange, readOnly }) {
  function handleKey(e, i) {
    if (e.key === 'ArrowRight' && i < 10) onChange(i + 1)
    else if (e.key === 'ArrowLeft' && i > 0) onChange(i - 1)
    else if (e.key === ' ' || e.key === 'Enter') onChange(i)
  }

  return (
    <div className="fp-nps-wrap">
      <div className="fp-nps-group" role="radiogroup" aria-label="NPS score">
        {Array.from({ length: 11 }, (_, i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={`${i} of 10`}
            tabIndex={value != null ? (value === i ? 0 : -1) : (i === 0 ? 0 : -1)}
            className={`fp-nps-btn${value === i ? ' fp-nps-btn--selected' : ''}`}
            onClick={() => !readOnly && onChange(i)}
            onKeyDown={(e) => !readOnly && handleKey(e, i)}
            disabled={readOnly}
          >
            {i}
          </button>
        ))}
      </div>
      <div className="fp-nps-labels">
        <span className="fp-nps-label">Not likely</span>
        <span className="fp-nps-label">Very likely</span>
      </div>
    </div>
  )
}

function ReadOnlyView({ event, feedback }) {
  const submittedOn = new Date(feedback.createdAt).toLocaleDateString('en', { day: 'numeric', month: 'short' })
  return (
    <div className="fp fp-readonly">
      <div className="fp-header">
        <p className="fp-event-name">{event.title}</p>
        <h1 className="fp-heading">Your feedback</h1>
        <p className="fp-sub">You shared this on {submittedOn}</p>
      </div>
      <div className="fp-card">
        <section className="fp-section">
          <h2 className="fp-q">Overall rating</h2>
          <StarGroup value={feedback.rating} onChange={() => {}} readOnly />
          <p className="fp-rating-label">{RATING_LABELS[feedback.rating]}</p>
        </section>
        <section className="fp-section">
          <h2 className="fp-q">Would you recommend this to a friend?</h2>
          <NpsGroup value={feedback.npsScore} onChange={() => {}} readOnly />
        </section>
        {feedback.tags?.length > 0 && (
          <section className="fp-section">
            <h2 className="fp-q">What stood out?</h2>
            <div className="fp-chips">
              {feedback.tags.map((t) => (
                <span key={t} className="chip chip--active">{TAG_LABELS[t] || t}</span>
              ))}
            </div>
          </section>
        )}
        {feedback.comment && (
          <section className="fp-section">
            <h2 className="fp-q">Anything else?</h2>
            <p className="fp-comment-text">{feedback.comment}</p>
          </section>
        )}
      </div>
      <div className="fp-actions">
        <Link to={`/events/${event.slug}`} className="btn btn--ghost">Back to event</Link>
      </div>
    </div>
  )
}

export default function FeedbackPage() {
  const { slug } = useParams()
  const { user, isLoggedIn } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const successRef = useRef(null)

  const [loading, setLoading]   = useState(true)
  const [event, setEvent]       = useState(null)
  const [myReg, setMyReg]       = useState(null)
  const [existing, setExisting] = useState(null) // already submitted feedback
  const [guardFail, setGuardFail] = useState(null) // { message, redirect }

  const [rating, setRating]     = useState(0)
  const [nps, setNps]           = useState(null)
  const [tags, setTags]         = useState([])
  const [comment, setComment]   = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess]   = useState(false)
  const [charAnnounce, setCharAnnounce] = useState('')

  if (!isLoggedIn) return <Navigate to={`/login?return=/events/${slug}/feedback`} replace />

  useEffect(() => {
    api.events.get(slug).then((evRes) => {
      if (evRes.error) { setGuardFail({ message: 'Event not found.', redirect: '/events' }); setLoading(false); return }
      const ev = evRes.data
      if (ev.status !== 'completed') {
        toast({ message: 'Feedback is only open after the event ends.' })
        navigate(`/events/${slug}`, { replace: true })
        return
      }
      setEvent(ev)
      api.registrations.listByUser(user.id).then((regRes) => {
        const reg = regRes.data?.find((r) => r.eventId === ev.id && r.status !== 'cancelled')
        if (!reg) {
          toast({ message: "You don't have a registration for this event." })
          navigate(`/events/${slug}`, { replace: true })
          return
        }
        setMyReg(reg)
        api.feedback.getByRegistration(reg.id).then((fbRes) => {
          if (!fbRes.error) setExisting(fbRes.data)
          setLoading(false)
        })
      })
    })
  }, [slug, user?.id])

  function toggleTag(t) {
    setTags((prev) => prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t])
  }

  function handleCommentChange(e) {
    const val = e.target.value
    setComment(val)
    if (val.length >= 450) setCharAnnounce(`${val.length} of 500 characters used`)
    else setCharAnnounce('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!rating || nps == null) return
    setSubmitting(true)
    const res = await api.feedback.create(event.id, {
      registrationId: myReg.id,
      userId: user.id,
      rating,
      npsScore: nps,
      comment: comment.trim() || null,
      tags,
    })
    setSubmitting(false)
    if (res.error) { toast({ message: res.error.message, variant: 'error' }); return }
    setSuccess(true)
    setTimeout(() => successRef.current?.focus(), 50)
  }

  const missingFields = []
  if (!rating) missingFields.push('a star rating')
  if (nps == null) missingFields.push('an NPS score')

  if (loading) return <div className="page fp-loading">Loading…</div>
  if (guardFail) return null

  if (existing && event) return (
    <div className="page">
      <ReadOnlyView event={event} feedback={existing} />
    </div>
  )

  if (success) return (
    <div className="page fp">
      <div className="fp-success" ref={successRef} tabIndex={-1} aria-live="assertive">
        <div className="fp-success-icon" aria-hidden="true">✓</div>
        <h1 className="fp-success-heading">Thanks — that helps</h1>
        <p className="fp-success-sub">Your feedback goes to the organizer only.</p>
        <div className="fp-actions">
          <Link to={`/events/${slug}`} className="btn btn--ghost">Back to event</Link>
          <Link to="/events" className="fp-quiet-link">Browse events</Link>
        </div>
      </div>
    </div>
  )

  return (
    <div className="page fp">
      <div className="fp-header">
        <p className="fp-event-name">{event?.title}</p>
        <h1 className="fp-heading">How was it?</h1>
        <p className="fp-sub">Takes about 30 seconds. Your answers go to the organizer.</p>
      </div>

      <form className="fp-card" onSubmit={handleSubmit} noValidate>
        {/* rating */}
        <section className="fp-section">
          <h2 className="fp-q">Overall rating</h2>
          <StarGroup value={rating} onChange={setRating} readOnly={false} />
          <p className="fp-rating-label" aria-live="polite">{RATING_LABELS[rating] || ' '}</p>
        </section>

        {/* nps */}
        <section className="fp-section">
          <h2 className="fp-q">Would you recommend this to a friend?</h2>
          <NpsGroup value={nps} onChange={setNps} readOnly={false} />
        </section>

        {/* tags */}
        <section className="fp-section">
          <h2 className="fp-q">What stood out?</h2>
          <p className="fp-hint">Optional · pick any</p>
          <div className="fp-chips">
            {VALID_FEEDBACK_TAGS.map((t) => (
              <button
                key={t}
                type="button"
                className={`chip${tags.includes(t) ? ' chip--active' : ''}`}
                aria-pressed={tags.includes(t)}
                onClick={() => toggleTag(t)}
              >
                {TAG_LABELS[t]}
              </button>
            ))}
          </div>
        </section>

        {/* comment */}
        <section className="fp-section">
          <h2 className="fp-q">Anything else?</h2>
          <div className="fp-textarea-wrap">
            <textarea
              className="inp fp-textarea"
              rows={4}
              placeholder="What worked, what didn't..."
              maxLength={500}
              value={comment}
              onChange={handleCommentChange}
            />
            <span
              className={`fp-char-count${comment.length > 450 ? ' fp-char-count--amber' : ''}`}
              aria-live="polite"
              aria-atomic="true"
            >
              {charAnnounce || `${comment.length}/500`}
            </span>
          </div>
        </section>

        {/* submit */}
        <div className="fp-submit-wrap">
          {missingFields.length > 0 && (
            <p className="fp-helper">Please add {missingFields.join(' and ')} to continue.</p>
          )}
          <button
            type="submit"
            className="btn btn--primary fp-submit-btn"
            disabled={submitting || missingFields.length > 0}
          >
            {submitting ? 'Sending…' : 'Send feedback'}
          </button>
        </div>
      </form>
    </div>
  )
}
