import { ClockIcon, PinIcon, CalendarIcon, ArrowUpRight } from '../Icons.jsx'
import { dayNumber, monthShort, timeRange } from '../../utils/datetime.js'
import './EventCard.css'

const badgeLabel = {
  Fests: 'FEST',
  Hackathons: 'HACKATHON',
  Workshops: 'WORKSHOP',
  Talks: 'TALK',
  Performances: 'PERFORMANCE',
}

export default function EventCard({ event, variant = 'small' }) {
  const {
    title,
    category,
    startsAt,
    endsAt,
    venueName,
    coverImageUrl,
  } = event
  const isLarge = variant === 'large'
  const badge = badgeLabel[category] || category.toUpperCase()

  return (
    <article
      className={`event-card card--flush card--interactive event-card--${variant}`}
    >
      <div className="event-card__media">
        <img
          className="event-card__img"
          src={coverImageUrl}
          alt={`${title} cover`}
          loading="lazy"
        />
        <div className="event-card__scrim" />
      </div>

      <div className="event-card__body">
        <span className="event-card__badge">{badge}</span>

        <div className="event-card__head">
          <div className="event-card__date-rule">
            <div className="date-block">
              <span className="date-block__day">{dayNumber(startsAt)}</span>
              <span className="date-block__month">{monthShort(startsAt)}</span>
            </div>
            <div className="event-card__rule" />
          </div>
          <h3 className="event-card__title">{title.toUpperCase()}</h3>
        </div>

        <div className="event-card__meta">
          {isLarge && (
            <p className="event-card__meta-row">
              <ClockIcon />
              <span>{timeRange(startsAt, endsAt)}</span>
            </p>
          )}
          <p className="event-card__meta-row">
            <PinIcon />
            <span>{venueName}</span>
          </p>
        </div>

        {isLarge ? (
          <button type="button" className="btn btn--primary event-card__cta">
            Get ticket
            <ArrowUpRight width="16" height="16" />
          </button>
        ) : (
          <button type="button" className="btn btn--quiet event-card__cta">
            Explore ↗
          </button>
        )}
      </div>

      {isLarge && (
        <p className="event-card__doodle" aria-hidden="true">
          MUSIC
          <br />
          FOOD
          <br />
          FRIENDS
        </p>
      )}
    </article>
  )
}
