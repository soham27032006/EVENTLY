import { ArrowUpRight, CalendarIcon } from '../Icons.jsx'
import campusEvening from '../../imports/image-1.png'
import './UpcomingRail.css'

const upcomingEvents = [
  {
    id: 'rail-01',
    day: '29',
    month: 'OCT',
    title: 'Open Mic',
    meta: 'Culture · Student Commons',
  },
  {
    id: 'rail-02',
    day: '31',
    month: 'OCT',
    title: 'Startup Stories',
    meta: 'Talk · Seminar Hall',
  },
]

export default function UpcomingRail() {
  return (
    <aside className="rail">
      <section className="rail__block">
        <h2 className="rail__eyebrow">
          <CalendarIcon className="rail__eyebrow-icon" />
          UPCOMING THIS WEEK
        </h2>
        <ul className="rail__list">
          {upcomingEvents.map((e, i) => (
            <li key={e.id} className="rail__row">
              {i > 0 && <hr className="divider rail__divider" />}
              <div className="rail__row-inner">
                <div className="date-block rail__date">
                  <span className="date-block__day">{e.day}</span>
                  <span className="date-block__month">{e.month}</span>
                </div>
                <span className="rail__dot" aria-hidden="true" />
                <div className="rail__row-text">
                  <span className="rail__title">{e.title}</span>
                  <span className="rail__meta">{e.meta}</span>
                </div>
                <ArrowUpRight className="rail__arrow" width="14" height="14" />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <article className="rail__culture">
        <div className="rail__culture-media">
          <img
            className="rail__culture-img"
            src={campusEvening}
            alt="Students at an evening campus event"
            loading="lazy"
          />
          <div className="rail__culture-scrim" />
        </div>
        <div className="rail__culture-body">
          <p className="rail__culture-eyebrow">MORE THAN EVENTS</p>
          <h3 className="rail__culture-title">A VIBRANT CAMPUS CULTURE</h3>
          <p className="rail__culture-sub">Explore. Participate. Belong.</p>
          <button type="button" className="rail__culture-btn" aria-label="Explore campus culture">
            <ArrowUpRight width="18" height="18" />
          </button>
        </div>
      </article>

      <p className="rail__doodle" aria-hidden="true">
        YOUR CAMPUS,
        <br />
        YOUR KIND OF PLANS →
      </p>
    </aside>
  )
}
