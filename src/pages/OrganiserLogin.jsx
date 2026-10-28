import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Button, Checkbox } from '@figma/astraui'
import { InputField } from '../components/fields'
import {
  ArrowRight, ArrowLeft, CalendarPlus, BarChart2, Users, ScanLine, GraduationCap, User, Mail,
} from 'lucide-react'
import { useAuth, getSavedEmail } from '../context/AuthContext'

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.edu\.in$/i.test(email)
}

const PERKS = [
  { icon: CalendarPlus, text: 'Create & publish events instantly' },
  { icon: Users,        text: 'View and manage attendee lists' },
  { icon: ScanLine,     text: 'Scan QR codes at the gate' },
  { icon: BarChart2,    text: 'See feedback & analytics' },
]

export default function OrganiserLogin() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const from = useLocation().state?.from
  const saved = getSavedEmail()
  const [name, setName] = useState('')
  const [club, setClub] = useState('')
  const [email, setEmail] = useState(saved)
  const [errors, setErrors] = useState({})

  const handleSubmit = (e) => {
    e.preventDefault()
    const errs = {}
    if (!name.trim()) errs.name = 'Please enter your full name.'
    if (!validateEmail(email)) errs.email = 'Enter a valid .edu.in email (e.g. you@college.edu.in)'
    if (Object.keys(errs).length) { setErrors(errs); return }
    login({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role: 'organiser',
      club: club.trim() || undefined,
    })
    // Return target comes from router state (set by /pricing), not a query param,
    // so a crafted link can't redirect off-site. Same-origin paths only.
    navigate(typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/org/events')
  }

  return (
    // min-h-screen, not h-screen: on short viewports the card is taller than
    // the window, and clipping it hides the submit button.
    <div className="login-backdrop login-backdrop-teal min-h-screen flex">
      <div
        className="hidden lg:block relative overflow-hidden"
        style={{ flex: 'none', width: '52%', height: '100vh', position: 'sticky', top: 0 }}
      >
        <img
          src="/organiser-side.webp"
          width={1024}
          height={1536}
          alt="Campus building at night"
          className="w-full h-full object-cover"
          style={{ objectPosition: 'center 80%' }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(105deg, rgba(3,14,20,0.9) 0%, rgba(3,14,20,0.78) 42%, rgba(3,14,20,0.42) 75%, rgba(3,14,20,0.55) 100%)',
          }}
        />
        <div className="absolute inset-0 flex flex-col justify-between p-3xl">
          <div className="flex items-center gap-md">
            <GraduationCap size={34} style={{ color: 'var(--org-accent)' }} />
            <span style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.01em', color: 'white' }}>
              Evently
            </span>
          </div>

          <div style={{ maxWidth: 460 }}>
            <p
              className="uppercase tracking-widest mb-md"
              style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem', fontWeight: 600 }}
            >
              Campus Event Platform
            </p>
            <h1 style={{ fontSize: '2.6rem', fontWeight: 700, lineHeight: 1.12, color: 'white' }}>
              Organise events<br />
              that <span style={{ color: 'var(--org-accent)' }}>matter.</span>
            </h1>
            <p
              className="mt-lg"
              style={{ color: 'rgba(255,255,255,0.78)', fontSize: '1.05rem', lineHeight: 1.6, maxWidth: 380 }}
            >
              Create events, publish to students, manage registrations, and check in attendees — all in one place.
            </p>

            <div className="flex flex-col gap-md mt-xl">
              {PERKS.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-lg">
                  <span
                    className="flex items-center justify-center rounded-corner-md flex-shrink-0"
                    style={{
                      width: 36, height: 36,
                      background: 'rgba(46,230,197,0.14)',
                      border: '1px solid rgba(46,230,197,0.3)',
                    }}
                  >
                    <Icon size={16} style={{ color: 'var(--org-accent)' }} />
                  </span>
                  <span style={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.95rem' }}>{text}</span>
                </div>
              ))}
            </div>

          </div>

          <div className="flex items-center gap-md">
            <span style={{ width: 2, height: 14, background: 'var(--org-accent)' }} />
            <p
              className="uppercase tracking-widest"
              style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.7rem', fontWeight: 600 }}
            >
              Empowering campus experiences
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-2xl relative">
        <span className="signin-glow signin-glow-teal" style={{ maxWidth: 720, margin: 'auto' }} />
        <div
          className="signin-card signin-card-teal w-full rounded-corner-lg flex flex-col gap-lg animate-fade-up"
          style={{
            maxWidth: 500,
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid var(--border-primary)',
          }}
        >
          <button
            className="flex items-center gap-sm text-text-secondary hover:text-text-primary transition-colors w-fit"
            onClick={() => navigate('/login')}
          >
            <ArrowLeft size={15} />
            <span className="text-label-sm">Back</span>
          </button>

          <div>
            <div
              className="rounded-corner-md p-md w-fit mb-lg"
              style={{ background: 'rgba(46,230,197,0.12)', border: '1px solid rgba(46,230,197,0.28)' }}
            >
              <CalendarPlus size={30} style={{ color: 'var(--org-accent)' }} />
            </div>
            <h1 className="text-text-primary" style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.2 }}>
              Organiser sign in
            </h1>
            <p className="text-text-secondary mt-sm" style={{ fontSize: '1rem', lineHeight: 1.6 }}>
              Use your university <strong>.edu.in</strong> email. Organisers can create and manage events.
              Your email will be remembered for next time.
            </p>
          </div>

          {/* noValidate: the custom .edu.in message replaces the browser's type=email tooltip */}
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-lg">
            <InputField
              label="Full name"
              name="name"
              autoComplete="name"
              placeholder="e.g. Soham Sahu"
              prefix={<User size={15} />}
              value={name}
              onChange={(v) => { setName(v); setErrors((p) => ({ ...p, name: '' })) }}
            />
            {errors.name && <p className="text-label-sm text-danger -mt-md">{errors.name}</p>}

            <InputField
              label="Club / Society name"
              name="club"
              autoComplete="organization"
              placeholder="e.g. CS & Engineering Club"
              prefix={<Users size={15} />}
              value={club}
              onChange={setClub}
            />

            <InputField
              label="University email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@college.edu.in"
              prefix={<Mail size={15} />}
              value={email}
              onChange={(v) => { setEmail(v); setErrors((p) => ({ ...p, email: '' })) }}
            />
            {errors.email && <p className="text-label-sm text-danger -mt-md">{errors.email}</p>}

            {saved && (
              <Checkbox
                label="Using your saved email address"
                defaultChecked
                onChange={(on) => setEmail(on ? saved : '')}
              />
            )}

            <Button variant="primary" iconEnd={<ArrowRight size={16} />}>
              Sign in as Organiser
            </Button>
          </form>

          <p className="text-video-title text-text-tertiary text-center">
            Are you a student?{' '}
            <button
              className="hover:underline"
              style={{ color: 'var(--org-accent)' }}
              onClick={() => navigate('/login/student')}
            >
              Sign in here
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
