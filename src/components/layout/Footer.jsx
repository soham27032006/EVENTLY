import { Link } from 'react-router-dom'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="page footer__inner">
        <div className="footer__brand">
          <span className="footer__wordmark">Evently</span>
          <p className="meta footer__tagline">
            Real events, real people — discover what's happening on your campus.
          </p>
        </div>

        <div className="footer__cols">
          <nav className="footer__col" aria-label="Discover">
            <span className="eyebrow">Discover</span>
            <Link to="/">Home</Link>
            <Link to="/tickets">Tickets</Link>
            <Link to="/dashboard">Dashboard</Link>
          </nav>
          <nav className="footer__col" aria-label="Company">
            <span className="eyebrow">Company</span>
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
          </nav>
        </div>
      </div>

      <div className="page footer__bottom">
        <span className="meta">© 2026 Evently</span>
      </div>
    </footer>
  )
}
