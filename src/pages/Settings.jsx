import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { Badge, Button } from '@figma/astraui'
import { User, Mail, Shield, LogOut, Award } from 'lucide-react'

export default function Settings() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) {
    return (
      <div className="p-2xl flex flex-col items-center gap-lg text-center">
        <p className="text-label text-text-secondary">You are not signed in.</p>
      </div>
    )
  }

  const initials = user.name
    .trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()

  const handleSignOut = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="p-2xl max-w-2xl mx-auto flex flex-col gap-xl animate-fade-up">
      <div>
        <h1 className="text-title text-text-primary">Account Settings</h1>
        <p className="text-label-sm text-text-secondary mt-xs">Manage your Evently profile and preferences.</p>
      </div>

      <div className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-xl" style={{ border: '1px solid var(--border-primary)' }}>
        <h2 className="text-label text-text-primary font-semibold">Profile</h2>

        <div className="flex items-center gap-xl">
          <div
            className="rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0"
            style={{
              width: 64, height: 64, fontSize: '1.4rem',
              background: 'var(--brand-primary)',
            }}
            role="img"
            aria-label={user.name}
          >
            <span aria-hidden="true">{initials}</span>
          </div>
          <div>
            <p className="text-label text-text-primary font-semibold">{user.name}</p>
            <p className="text-label-sm text-text-secondary">{user.email}</p>
            <div className="mt-sm">
              <Badge
                label={user.role === 'organiser' ? 'Organiser' : 'Student'}
                variant={user.role === 'organiser' ? 'brand' : 'success'}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-lg">
          <div className="flex items-center gap-lg py-md" style={{ borderTop: '1px solid var(--border-primary)' }}>
            <User size={16} className="text-text-tertiary flex-shrink-0" />
            <div className="flex-1">
              <p className="text-video-title text-text-tertiary">Full name</p>
              <p className="text-label-sm text-text-primary">{user.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-lg py-md" style={{ borderTop: '1px solid var(--border-primary)' }}>
            <Mail size={16} className="text-text-tertiary flex-shrink-0" />
            <div className="flex-1">
              <p className="text-video-title text-text-tertiary">Email</p>
              <p className="text-label-sm text-text-primary">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-lg py-md" style={{ borderTop: '1px solid var(--border-primary)' }}>
            <Shield size={16} className="text-text-tertiary flex-shrink-0" />
            <div className="flex-1">
              <p className="text-video-title text-text-tertiary">Role</p>
              <p className="text-label-sm text-text-primary capitalize">{user.role}</p>
            </div>
          </div>
          {user.role === 'student' && (
            <div className="flex items-center gap-lg py-md" style={{ borderTop: '1px solid var(--border-primary)' }}>
              <Award size={16} className="text-text-tertiary flex-shrink-0" />
              <div className="flex-1">
                <p className="text-video-title text-text-tertiary">Activity Passport</p>
                <p className="text-label-sm text-text-primary">Your verified event transcript</p>
              </div>
              <Button variant="subtle" size="small" onClick={() => navigate('/passport')}>Open</Button>
            </div>
          )}
        </div>
      </div>

      <div
        className="rounded-corner-lg p-lg"
        style={{ background: 'var(--brand-tertiary)', border: '1px solid var(--border-primary)' }}
      >
        <p className="text-video-title text-text-secondary" style={{ lineHeight: 1.6 }}>
          This is a demo application — profile editing and password changes are not available.
          Data resets when you clear browser storage.
        </p>
      </div>

      <button
        onClick={handleSignOut}
        className="flex items-center gap-md px-lg py-md rounded-corner-md text-label-sm transition-colors self-start"
        style={{ color: 'var(--danger)', border: '1px solid var(--danger)', background: 'transparent' }}
        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(220,38,38,0.06)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
      >
        <LogOut size={16} />
        Sign out
      </button>
    </div>
  )
}
