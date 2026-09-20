import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, InputField } from '@figma/astraui'
import { ArrowRight, ArrowLeft, CalendarPlus, BarChart2, Users, CheckSquare } from 'lucide-react'
import { useAuth, getSavedEmail } from '../context/AuthContext'

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.edu\.in$/i.test(email)
}

export default function OrganiserLogin() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [name, setName] = useState('')
  const [club, setClub] = useState('')
  const [email, setEmail] = useState(getSavedEmail)
  const [errors, setErrors] = useState({})

  const handleSubmit = (e) => {
    e.preventDefault()
    const errs = {}
    if (!name.trim()) errs.name = 'Please enter your full name.'
    if (!validateEmail(email)) errs.email = 'Enter a valid .edu.in email (e.g. you@college.edu.in)'
    if (Object.keys(errs).length) { setErrors(errs); return }
    login({ name: name.trim(), email: email.trim().toLowerCase(), role: 'organiser', club: club.trim() || undefined })
    navigate('/')
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--brand-tertiary)' }}>
      <div
        className="hidden lg:flex flex-col justify-between p-2xl"
        style={{
          width: 420, flexShrink: 0,
          background: 'linear-gradient(160deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
        }}
      >
        <div className="relative flex-1 flex flex-col justify-center overflow-hidden">
          <div
            className="orb-1 absolute rounded-full"
            style={{ width: 280, height: 280, top: 40, right: -60, background: 'radial-gradient(circle, rgba(44,83,100,0.7) 0%, transparent 70%)' }}
          />
          <div
            className="orb-3 absolute rounded-full"
            style={{ width: 160, height: 160, bottom: 100, left: 20, background: 'radial-gradient(circle, rgba(32,58,67,0.8) 0%, transparent 70%)' }}
          />
          <div className="relative z-10 flex flex-col gap-2xl animate-fade-up">
            <div
              className="rounded-corner-md p-lg w-fit"
              style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)' }}
            >
              <CalendarPlus size={32} style={{ color: 'white' }} />
            </div>
            <div>
              <h2 style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.2, color: 'white' }}>
                Organise events<br />that matter.
              </h2>
              <p className="text-label-sm mt-lg" style={{ color: 'rgba(255,255,255,0.6)', lineHeight: 1.7 }}>
                Create events, publish to students, manage registrations, and check in attendees.
              </p>
            </div>
            <div className="flex flex-col gap-lg">
              {[
                { icon: CalendarPlus, text: 'Create & publish events instantly' },
                { icon: Users,        text: 'View and manage attendee lists' },
                { icon: CheckSquare,  text: 'Scan QR codes at the gate' },
                { icon: BarChart2,    text: 'See feedback & analytics' },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-lg">
                  <Icon size={15} style={{ color: 'rgba(255,255,255,0.65)', flexShrink: 0 }} />
                  <span className="text-label-sm" style={{ color: 'rgba(255,255,255,0.65)' }}>{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="text-video-title" style={{ color: 'rgba(255,255,255,0.3)' }}>
          Evently · Campus Event Platform
        </p>
      </div>

      <div className="flex-1 flex items-center justify-center p-2xl">
        <div className="w-full max-w-md flex flex-col gap-xl">
          <button
            className="flex items-center gap-sm text-text-secondary hover:text-text-primary transition-colors w-fit"
            onClick={() => navigate('/login')}
          >
            <ArrowLeft size={15} />
            <span className="text-label-sm">Back</span>
          </button>

          <div className="animate-fade-up">
            <div className="rounded-corner-md p-md w-fit mb-lg" style={{ background: 'var(--brand-tertiary)' }}>
              <CalendarPlus size={22} className="text-brand-primary" />
            </div>
            <h1 className="text-title text-text-primary">Organiser sign in</h1>
            <p className="text-label-sm text-text-secondary mt-xs">
              Use your university <strong>.edu.in</strong> email. Organisers can create and manage events.
              Your email will be remembered for next time.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-lg animate-fade-up delay-100"
          >
            <InputField
              label="Full name"
              placeholder="e.g. Ahmed Khan"
              value={name}
              onChange={(v) => { setName(v); setErrors((p) => ({ ...p, name: '' })) }}
            />
            {errors.name && <p className="text-label-sm text-danger -mt-md">{errors.name}</p>}

            <InputField
              label="Club / Society name (optional)"
              placeholder="e.g. CS & Engineering Club"
              value={club}
              onChange={setClub}
            />

            <InputField
              label="University email"
              placeholder="you@college.edu.in"
              value={email}
              onChange={(v) => { setEmail(v); setErrors((p) => ({ ...p, email: '' })) }}
            />
            {errors.email && <p className="text-label-sm text-danger -mt-md">{errors.email}</p>}

            {getSavedEmail() && getSavedEmail() === email && (
              <p className="text-video-title text-text-tertiary -mt-md">
                ✓ Using your saved email address
              </p>
            )}

            <Button variant="primary" iconEnd={<ArrowRight size={16} />}>
              Sign in as Organiser
            </Button>
          </form>

          <p className="text-video-title text-text-tertiary text-center animate-fade-up delay-200">
            Are you a student?{' '}
            <button className="text-brand-primary hover:underline" onClick={() => navigate('/login/student')}>
              Sign in here
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
