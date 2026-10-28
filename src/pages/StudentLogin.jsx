import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Button, Checkbox } from '@figma/astraui'
import { InputField } from '../components/fields'
import {
  ArrowRight, ArrowLeft, GraduationCap, Search, Star, Users, User, Mail,
} from 'lucide-react'
import { useAuth, getSavedEmail } from '../context/AuthContext'

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.edu\.in$/i.test(email)
}

const PERKS = [
  { icon: Search, text: 'Discover events by category' },
  { icon: Star,   text: 'Get a QR ticket in seconds' },
  { icon: Users,  text: 'See who else is attending' },
]

export default function StudentLogin() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const from = useLocation().state?.from
  const saved = getSavedEmail()
  const [name, setName] = useState('')
  const [email, setEmail] = useState(saved)
  const [errors, setErrors] = useState({})

  const handleSubmit = (e) => {
    e.preventDefault()
    const errs = {}
    if (!name.trim()) errs.name = 'Please enter your full name.'
    if (!validateEmail(email)) errs.email = 'Enter a valid .edu.in email (e.g. you@college.edu.in)'
    if (Object.keys(errs).length) { setErrors(errs); return }
    login({ name: name.trim(), email: email.trim().toLowerCase(), role: 'student' })
    // Return target comes from router state (set by /verify), not a query param,
    // so a crafted link can't redirect off-site. Same-origin paths only.
    navigate(typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/')
  }

  return (
    // h-screen so the photo panel is exactly one viewport tall and the crop we
    // pick is the crop the user sees.
    <div className="login-backdrop h-screen overflow-hidden flex">
      <div
        className="hidden lg:block relative overflow-hidden"
        style={{ flex: 'none', width: '52%', height: '100%' }}
      >
        <img
          src="/login-side.webp"
          width={1024}
          height={1536}
          alt="Students on campus at dusk"
          className="w-full h-full object-cover"
          style={{ objectPosition: 'center 80%' }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(8,5,20,0.82) 0%, rgba(8,5,20,0.5) 45%, rgba(8,5,20,0.2) 72%, rgba(8,5,20,0.45) 100%)',
          }}
        />
        <div className="absolute inset-0 flex flex-col justify-between p-3xl">
          <div className="flex items-center gap-md">
            <GraduationCap size={34} style={{ color: '#a99cff' }} />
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
            <h1 style={{ fontSize: '2.9rem', fontWeight: 700, lineHeight: 1.12, color: 'white' }}>
              Your campus,<br />
              <span style={{ color: '#a99cff' }}>your events.</span>
            </h1>
            <p
              className="mt-lg"
              style={{ color: 'rgba(255,255,255,0.78)', fontSize: '1.05rem', lineHeight: 1.6, maxWidth: 360 }}
            >
              Browse events, register instantly, and carry your QR ticket everywhere.
            </p>

            <div className="flex flex-col gap-lg mt-2xl">
              {PERKS.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-lg">
                  <span
                    className="flex items-center justify-center rounded-full flex-shrink-0"
                    style={{
                      width: 36, height: 36,
                      background: 'rgba(255,255,255,0.12)',
                      border: '1px solid rgba(255,255,255,0.2)',
                    }}
                  >
                    <Icon size={16} style={{ color: 'white' }} />
                  </span>
                  <span style={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.95rem' }}>{text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-md">
            <span style={{ width: 2, height: 14, background: 'rgba(169,156,255,0.8)' }} />
            <p
              className="uppercase tracking-widest"
              style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.7rem', fontWeight: 600 }}
            >
              A brighter campus together
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-2xl overflow-y-auto relative">
        <span className="signin-glow" style={{ maxWidth: 720, margin: 'auto' }} />
        <div
          className="signin-card w-full rounded-corner-lg flex flex-col gap-lg animate-fade-up"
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
            <div className="rounded-corner-md p-md w-fit mb-lg" style={{ background: 'var(--brand-tertiary)' }}>
              <GraduationCap size={30} className="text-brand-primary" />
            </div>
            <h1 className="text-text-primary" style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.2 }}>
              Student sign in
            </h1>
            <p className="text-text-secondary mt-sm" style={{ fontSize: '1rem', lineHeight: 1.6 }}>
              Use your university <strong>.edu.in</strong> email. Your email will be remembered for next time.
            </p>
          </div>

          {/* noValidate: the custom .edu.in message replaces the browser's type=email tooltip */}
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-lg">
            <InputField
              label="Full name"
              name="name"
              autoComplete="name"
              placeholder="e.g. Sara Mehta"
              prefix={<User size={15} />}
              value={name}
              onChange={(v) => { setName(v); setErrors((p) => ({ ...p, name: '' })) }}
            />
            {errors.name && <p className="text-label-sm text-danger -mt-md">{errors.name}</p>}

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
              Sign in as Student
            </Button>
          </form>

          <p className="text-video-title text-text-tertiary text-center">
            Are you an event organiser?{' '}
            <button className="text-brand-primary hover:underline" onClick={() => navigate('/login/organiser')}>
              Sign in here
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
