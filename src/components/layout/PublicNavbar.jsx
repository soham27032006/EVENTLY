import { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { SearchIcon, MenuIcon, CloseIcon } from '../Icons.jsx'
import './PublicNavbar.css'

export default function PublicNavbar() {
  const { isLoggedIn } = useAuth()
  const [open, setOpen] = useState(false)

  const links = [
    { to: '/', label: 'Home', end: true },
    { to: '/tickets', label: 'Tickets' },
    { to: isLoggedIn ? '/dashboard' : '/login', label: 'Dashboard' },
  ]

  return (
    <header className="navbar">
      <div className="page navbar__inner">
        <Link to="/" className="navbar__brand" onClick={() => setOpen(false)}>
          Evently
        </Link>

        <nav className="navbar__links" aria-label="Primary">
          {links.map((l) => (
            <NavLink
              key={l.label}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                isActive ? 'navbar__link navbar__link--active' : 'navbar__link'
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar__actions">
          <button type="button" className="navbar__icon-btn" aria-label="Search">
            <SearchIcon />
          </button>
          <Link to="/login" className="btn btn--primary navbar__login">
            Log in
          </Link>
          <button
            type="button"
            className="navbar__icon-btn navbar__toggle"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {open && (
        <div className="navbar__panel">
          <nav className="page navbar__panel-inner" aria-label="Mobile">
            {links.map((l) => (
              <NavLink
                key={l.label}
                to={l.to}
                end={l.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  isActive
                    ? 'navbar__panel-link navbar__panel-link--active'
                    : 'navbar__panel-link'
                }
              >
                {l.label}
              </NavLink>
            ))}
            <Link
              to="/login"
              className="btn btn--primary"
              onClick={() => setOpen(false)}
            >
              Log in
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}
