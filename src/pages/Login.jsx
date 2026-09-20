import { useNavigate } from 'react-router-dom'
import { ArrowRight, GraduationCap, CalendarPlus } from 'lucide-react'

export default function Login() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--brand-tertiary)' }}>
      <div
        className="hidden lg:block flex-1 relative overflow-hidden"
        style={{ maxWidth: 600 }}
      >
        <img
          src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&q=90"
          alt="University students"
          className="w-full h-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, rgba(20,10,50,0.72) 0%, rgba(82,80,243,0.45) 100%)',
          }}
        />
        <div className="absolute bottom-2xl left-2xl right-2xl">
          <p
            className="text-video-title uppercase tracking-widest mb-sm"
            style={{ color: 'rgba(255,255,255,0.55)' }}
          >
            Campus Event Platform
          </p>
          <h1
            style={{ fontSize: '2.2rem', fontWeight: 700, lineHeight: 1.2, color: 'white' }}
          >
            Your entire campus<br />social life, organised.
          </h1>
          <p
            className="text-label-sm mt-lg"
            style={{ color: 'rgba(255,255,255,0.65)', lineHeight: 1.7, maxWidth: 380 }}
          >
            Discover events, register with one tap, and carry your QR ticket everywhere. Sign in to get started.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-2xl">
        <div className="w-full max-w-md flex flex-col gap-xl">
          <div className="animate-fade-up">
            <h2 className="text-title text-text-primary">Sign in to Evently</h2>
            <p className="text-label-sm text-text-secondary mt-xs">
              Choose your role to continue. All accounts require a <strong>.edu.in</strong> email.
            </p>
          </div>

          <button
            className="bg-surface-bg rounded-corner-lg border border-border-primary p-xl flex items-start gap-xl text-left card-lift hover:border-border-selected transition-colors animate-fade-up delay-100"
            onClick={() => navigate('/login/student')}
          >
            <div
              className="rounded-corner-md p-lg flex-shrink-0"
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
            className="bg-surface-bg rounded-corner-lg border border-border-primary p-xl flex items-start gap-xl text-left card-lift hover:border-border-selected transition-colors animate-fade-up delay-200"
            onClick={() => navigate('/login/organiser')}
          >
            <div
              className="rounded-corner-md p-lg flex-shrink-0"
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

          <p className="text-video-title text-text-tertiary text-center animate-fade-up delay-300">
            Phase 1 demo — data resets on page refresh
          </p>
        </div>
      </div>
    </div>
  )
}
