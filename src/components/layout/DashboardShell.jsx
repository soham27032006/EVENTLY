import { useState, useEffect, useRef } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import {
  HomeIcon,
  CalendarIcon,
  StarIcon,
  GridIcon,
  MenuIcon,
  CloseIcon,
  ArrowUpRight,
  ChevronDownIcon,
} from '../Icons.jsx'
import './DashboardShell.css'

const studentNav = [
  { to: '/dashboard', label: 'Dashboard', Icon: HomeIcon, end: true },
  { to: '/dashboard/registrations', label: 'My Registrations', Icon: CalendarIcon },
  { to: '/dashboard/activity', label: 'My Activity', Icon: StarIcon },
]

const organizerNav = [
  { to: '/dashboard', label: 'Dashboard', Icon: HomeIcon, end: true },
  { to: '/dashboard/events', label: 'My Events', Icon: GridIcon },
]

function UserBlock({ onClose }) {
  const { user, role, logout, switchRole } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const triggerRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target) &&
          triggerRef.current && !triggerRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    function handleKey(e) {
      if (e.key === 'Escape') { setMenuOpen(false); triggerRef.current?.focus() }
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [menuOpen])

  function handleSwitchRole() {
    switchRole()
    setMenuOpen(false)
    if (onClose) onClose()
    navigate('/dashboard')
  }

  function handleLogout() {
    logout()
    setMenuOpen(false)
    navigate('/')
  }

  if (!user) return null
  const otherRole = role === 'student' ? 'organizer' : 'student'

  return (
    <div className="db-user-block">
      {menuOpen && (
        <div className="db-user-menu" ref={menuRef} role="menu">
          <button
            type="button"
            className="db-user-menu__item"
            role="menuitem"
            onClick={handleSwitchRole}
          >
            Switch to {otherRole}
          </button>
          <hr className="divider" />
          <button
            type="button"
            className="db-user-menu__item db-user-menu__item--danger"
            role="menuitem"
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      )}
      <button
        type="button"
        ref={triggerRef}
        className="db-user-trigger"
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-label="User menu"
        onClick={() => setMenuOpen((v) => !v)}
      >
        <div className="db-avatar" aria-hidden="true">{user.initial}</div>
        <div className="db-user-info">
          <span className="db-user-name">{user.name}</span>
          <span className="db-user-role">{role}</span>
        </div>
        <ChevronDownIcon
          className={`db-user-chevron${menuOpen ? ' db-user-chevron--open' : ''}`}
          width="14"
          height="14"
        />
      </button>
    </div>
  )
}

function Sidebar({ navItems, onNavClick }) {
  return (
    <div className="db-sidebar__inner">
      <Link to="/" className="db-sidebar__wordmark" onClick={onNavClick}>
        Evently
      </Link>

      <nav className="db-sidebar__nav" aria-label="Dashboard navigation">
        <ul className="db-sidebar__list">
          {navItems.map(({ to, label, Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onNavClick}
                className={({ isActive }) =>
                  isActive
                    ? 'db-sidebar__link db-sidebar__link--active'
                    : 'db-sidebar__link'
                }
                aria-current={undefined}
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className="db-sidebar__icon"
                      width="16"
                      height="16"
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                    {isActive && <span className="visually-hidden">(current page)</span>}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="db-sidebar__foot">
        <UserBlock onClose={onNavClick} />
      </div>
    </div>
  )
}

export default function DashboardShell({ children }) {
  const { role } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const hamburgerRef = useRef(null)
  const drawerRef = useRef(null)

  const navItems = role === 'organizer' ? organizerNav : studentNav

  useEffect(() => {
    if (!mobileOpen) return

    const firstFocusable = drawerRef.current?.querySelector(
      'a[href], button:not([disabled])',
    )
    firstFocusable?.focus()

    function handleKey(e) {
      if (e.key === 'Escape') {
        setMobileOpen(false)
        hamburgerRef.current?.focus()
      }
      if (e.key === 'Tab') {
        const focusable = Array.from(
          drawerRef.current?.querySelectorAll(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ) ?? [],
        )
        if (!focusable.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey) {
          if (document.activeElement === first) { e.preventDefault(); last.focus() }
        } else {
          if (document.activeElement === last) { e.preventDefault(); first.focus() }
        }
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [mobileOpen])

  function closeDrawer() {
    setMobileOpen(false)
    hamburgerRef.current?.focus()
  }

  return (
    <div className="db-shell">
      {/* Mobile top bar */}
      <div className="db-topbar">
        <Link to="/" className="db-topbar__wordmark">Evently</Link>
        <button
          type="button"
          ref={hamburgerRef}
          className="db-topbar__hamburger navbar__icon-btn"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside className="db-sidebar" aria-label="Dashboard">
        <Sidebar navItems={navItems} />
      </aside>

      {/* Mobile drawer + backdrop */}
      {mobileOpen && (
        <div
          className="db-backdrop"
          aria-hidden="true"
          onClick={closeDrawer}
        />
      )}
      <aside
        ref={drawerRef}
        className={`db-drawer${mobileOpen ? ' db-drawer--open' : ''}`}
        aria-label="Dashboard"
        aria-hidden={!mobileOpen}
      >
        <Sidebar navItems={navItems} onNavClick={closeDrawer} />
      </aside>

      {/* Content */}
      <main className="db-content" id="main-content">
        <div className="db-content__inner">
          {children}
        </div>
      </main>
    </div>
  )
}
