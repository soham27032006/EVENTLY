import { useState, useRef, useEffect, startTransition } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { SidebarNavigation, SidebarButton, Avatar, Tooltip } from '@figma/astraui'
import { Home, CalendarDays, BookOpen, Folder, Settings, Plus, LayoutDashboard, LogOut, LogIn, Award, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Layout({ children }) {
  const navigate = useNavigate()
  const { pathname, search, hash } = useLocation()
  const { user, logout } = useAuth()
  const [settled] = useState(true)
  const [showProfile, setShowProfile] = useState(false)
  const profileRef = useRef(null)
  const avatarRef = useRef(null)
  const firstItemRef = useRef(null)

  const isOrganiser = user?.role === 'organiser'

  const studentNav = [
    { key: '/',              icon: Home,           label: 'Home' },
    { key: '/events',        icon: CalendarDays,   label: 'Browse Events' },
    { key: '/registrations', icon: BookOpen,        label: 'My Tickets' },
    { key: '/activity',      icon: Folder,          label: 'Activity' },
    { key: '/passport',      icon: Award,           label: 'Passport' },
  ]

  const organiserNav = [
    { key: '/',                  icon: Home,            label: 'Home' },
    { key: '/events',            icon: CalendarDays,    label: 'Browse Events' },
    { key: '/registrations',     icon: BookOpen,         label: 'My Tickets' },
    { key: '/activity',          icon: Folder,           label: 'Activity' },
    { key: '/org/events/create', icon: Plus,             label: 'Create Event' },
    { key: '/org/events',        icon: LayoutDashboard,  label: 'My Events' },
  ]

  const navItems = isOrganiser ? organiserNav : studentNav

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U'

  const activeKey = navItems.reduce((winner, item) => {
    const isCandidate =
      pathname === item.key ||
      (item.key !== '/' && pathname.startsWith(item.key + '/'))
    if (!isCandidate) return winner
    if (winner === null || item.key.length > winner.length) return item.key
    return winner
  }, null)

  useEffect(() => {
    if (!showProfile) return
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfile(false)
      }
    }
    // Escape closes the menu and returns focus to the avatar.
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setShowProfile(false)
      avatarRef.current?.focus()
    }
    document.addEventListener('mousedown', handler)
    document.addEventListener('keydown', onKey)
    // Focus the first item when the menu opens.
    firstItemRef.current?.focus()
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('keydown', onKey)
    }
  }, [showProfile])

  const handleSignOut = () => {
    setShowProfile(false)
    // BrowserRouter applies location changes in a transition. Signing out in
    // the same transition stops ProtectedRoute from rendering the current page
    // signed out and redirecting to that page's role login instead of /login.
    // `from` is the return target that redirect used to leave on /login.
    startTransition(() => {
      logout()
      navigate('/login', { state: { from: pathname + search + hash } })
    })
  }

  const handleViewProfile = () => {
    setShowProfile(false)
    navigate('/settings')
  }

  return (
    <div className="app-shell flex h-screen overflow-hidden">
      <SidebarNavigation
        footer={!user ? (
          // Signed-out visitors (public event pages) get a sign-in button that returns here.
          <div className="relative flex flex-col items-center gap-sm">
            <Tooltip content="Sign in" position="right">
              <SidebarButton
                icon={<LogIn size={22} strokeWidth={1.5} aria-hidden="true" focusable="false" />}
                aria-label="Sign in"
                onClick={() => navigate('/login', { state: { from: pathname + search + hash } })}
              />
            </Tooltip>
          </div>
        ) : (
          <div className="relative flex flex-col items-center gap-sm" ref={profileRef}>
            {showProfile && (
              <div
                id="profile-menu"
                role="menu"
                aria-label="Profile"
                className="absolute bottom-full mb-sm left-0 rounded-corner-lg shadow-lg z-50 overflow-hidden animate-fade-up"
                style={{
                  background: 'var(--surface-bg)',
                  border: '1px solid var(--border-primary)',
                  width: 200,
                }}
              >
                <div role="presentation" className="px-lg py-md border-b border-border-secondary">
                  <p className="text-label-sm text-text-primary font-semibold truncate">{user?.name}</p>
                  <p className="text-video-title text-text-tertiary truncate">{user?.email}</p>
                  <p className="text-video-title mt-xs" style={{ color: isOrganiser ? 'var(--brand-primary)' : 'var(--success)' }}>
                    {isOrganiser ? 'Organiser' : 'Student'}
                  </p>
                </div>
                <button
                  ref={firstItemRef}
                  role="menuitem"
                  className="w-full flex items-center gap-md px-lg py-md text-label-sm text-text-primary hover:bg-brand-tertiary transition-colors"
                  onClick={handleViewProfile}
                >
                  <User size={14} />
                  View profile
                </button>
                <button
                  role="menuitem"
                  className="w-full flex items-center gap-md px-lg py-md text-label-sm hover:bg-brand-tertiary transition-colors"
                  style={{ color: 'var(--danger)' }}
                  onClick={handleSignOut}
                >
                  <LogOut size={14} />
                  Sign out
                </button>
              </div>
            )}

            <Tooltip content="Settings" position="right">
              <SidebarButton
                icon={<Settings size={22} strokeWidth={1.5} aria-hidden="true" focusable="false" />}
                onClick={() => navigate('/settings')}
                active={pathname === '/settings'}
                aria-label="Settings"
              />
            </Tooltip>

            <button
              ref={avatarRef}
              onClick={() => setShowProfile(p => !p)}
              className="rounded-full hover:opacity-90 transition-opacity"
              title="Profile & sign out"
              aria-label="Profile & sign out"
              aria-haspopup="menu"
              aria-expanded={showProfile}
              aria-controls="profile-menu"
            >
              <Avatar type="initial" initials={initials} size="medium" shape="circle" />
            </button>
          </div>
        )}
      >
        {navItems.map(({ key, icon: Icon, label }) => (
          <Tooltip key={key} content={label} position="right">
            <SidebarButton
              icon={<Icon size={22} strokeWidth={1.5} aria-hidden="true" focusable="false" />}
              active={activeKey === key}
              aria-label={label}
              onClick={() => navigate(key)}
            />
          </Tooltip>
        ))}
      </SidebarNavigation>

      <main
        className={`flex-1 bg-brand-tertiary overflow-y-auto transition-opacity duration-300 ${settled ? 'opacity-100' : 'opacity-0'}`}
      >
        {children}
      </main>
    </div>
  )
}
