import { useNavigate, useLocation } from 'react-router-dom'
import { ArrowRight, GraduationCap, CalendarPlus } from 'lucide-react'

export default function Login() {
  const navigate = useNavigate()
  // Forward the return target (state.from from the route guards) to the role login.
  const { state } = useLocation()

  return (
    // h-screen, not min-h-screen: the photo panel must match the viewport so the
    // crop we pick is the crop the user sees instead of scrolling past it.
    <div className="login-backdrop h-screen overflow-hidden flex">
      {/* Photo panel takes 57% of the width, full viewport height. Source is
          1024x1536 (2:3) so object-cover crops top/bottom — never stretches. */}
      <div
        className="hidden lg:block relative overflow-hidden"
        style={{ flex: 'none', width: '50%', height: '100%' }}
      >
        <img
          src="/login-side.webp"
          width={1024}
          height={1536}
          alt="Students on campus at dusk"
          className="w-full h-full object-cover"
          style={{ objectPosition: 'center 80%' }}
        />
        {/* Only enough scrim to keep the top-left copy legible — the photo's own
            colours are the point, so no brand wash over it. */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(8,5,20,0.68) 0%, rgba(8,5,20,0.28) 38%, rgba(8,5,20,0.1) 70%, rgba(8,5,20,0.3) 100%)',
          }}
        />
        <div className="absolute flex items-center gap-md" style={{ top: 48, left: 56 }}>
          <GraduationCap size={34} style={{ color: '#a99cff' }} />
          <span style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.01em', color: 'white' }}>
            Evently
          </span>
        </div>
        <div className="absolute" style={{ top: 150, left: 56, maxWidth: 560 }}>
          <p
            className="uppercase tracking-widest mb-sm"
            style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.9rem', fontWeight: 600 }}
          >
            Campus Event Platform
          </p>
          <h1 style={{ fontSize: '3.5rem', fontWeight: 700, lineHeight: 1.1, color: 'white' }}>
            Your campus<br />
            life, <span style={{ color: '#a99cff' }}>organised.</span>
          </h1>
          <p
            className="mt-lg"
            style={{
              color: 'rgba(255,255,255,0.78)',
              fontSize: '1.1rem',
              lineHeight: 1.65,
              maxWidth: 440,
            }}
          >
            Discover events, register in seconds, and be part of every moment on campus.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-2xl overflow-y-auto">
        <div className="w-full max-w-md flex flex-col gap-lg">
          <div className="animate-fade-up">
            <h2 className="text-title text-text-primary" style={{ fontWeight: 700 }}>
              Sign in to <span style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>Evently</span>
            </h2>
            <p className="text-label-sm text-text-secondary mt-xs">
              Choose your role to continue. All accounts require a <strong>.edu.in</strong> email.
            </p>
          </div>

          <button
            className="bg-surface-bg rounded-corner-lg border border-border-primary p-xl flex items-start gap-lg text-left card-lift hover:border-border-selected transition-colors animate-fade-up delay-100"
            onClick={() => navigate('/login/student', { state })}
          >
            <div
              className="rounded-corner-md p-md flex-shrink-0"
              style={{ background: 'var(--brand-tertiary)' }}
            >
              <GraduationCap size={26} className="text-brand-primary" />
            </div>
            <div className="flex-1">
              <h3 className="text-label text-text-primary font-semibold">I'm a Student</h3>
              <p className="text-label-sm text-text-secondary mt-xs" style={{ lineHeight: 1.6 }}>
                Browse events, register, and get your QR ticket instantly.
              </p>
            </div>
            <ArrowRight size={18} className="text-text-tertiary flex-shrink-0 mt-xs" />
          </button>

          <button
            className="bg-surface-bg rounded-corner-lg border border-border-primary p-xl flex items-start gap-lg text-left card-lift hover:border-border-selected transition-colors animate-fade-up delay-200"
            onClick={() => navigate('/login/organiser', { state })}
          >
            <div
              className="rounded-corner-md p-md flex-shrink-0"
              style={{ background: 'var(--brand-tertiary)' }}
            >
              <CalendarPlus size={26} className="text-brand-primary" />
            </div>
            <div className="flex-1">
              <h3 className="text-label text-text-primary font-semibold">I'm an Event Organiser</h3>
              <p className="text-label-sm text-text-secondary mt-xs" style={{ lineHeight: 1.6 }}>
                Create events, manage attendees, and scan tickets at the gate.
              </p>
            </div>
            <ArrowRight size={18} className="text-text-tertiary flex-shrink-0 mt-xs" />
          </button>

          <div className="flex flex-col items-center gap-md mt-md animate-fade-up delay-300">
            <p className="text-video-title text-text-tertiary">Same campus. More experiences.</p>
            <span
              style={{ width: 48, height: 2, borderRadius: 2, background: 'var(--brand-primary)' }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
