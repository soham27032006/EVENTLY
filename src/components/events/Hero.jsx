import { CrownDoodle } from '../Icons.jsx'
import heroImage from '../../imports/image-4.png'
import './Hero.css'

export default function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero__text">
        <p className="hero__eyebrow">CAMPUS EVENTS / CULTURE / COMMUNITY</p>
        <h1 id="hero-title" className="hero__title">
          <span className="hero__title-accent">REAL EVENTS.</span>
          <span className="hero__title-ink">REAL PEOPLE.</span>
        </h1>
        <p className="hero__lede">
          From electrifying fests to hands-on workshops,
          <br />
          discover what's happening on your campus.
        </p>
      </div>

      <div className="hero__media-wrap">
        <CrownDoodle className="hero__crown" />
        <div className="media hero__media">
          <img
            className="media__img"
            src={heroImage}
            alt="A student performs on stage to a live campus crowd at night"
          />
        </div>
        <p className="hero__doodle" aria-hidden="true">
          GOOD PEOPLE
          <br />
          GREAT EVENTS
        </p>
      </div>
    </section>
  )
}
