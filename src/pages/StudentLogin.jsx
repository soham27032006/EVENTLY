import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, InputField } from '@figma/astraui'
import { ArrowRight, GraduationCap, ArrowLeft, BookOpen, Users, Star } from 'lucide-react'
import { useAuth, getSavedEmail } from '../context/AuthContext'

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.edu\.in$/i.test(email)
}

export default function StudentLogin() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState(getSavedEmail)
  const [errors, setErrors] = useState({})

  const handleSubmit = (e) => {
    e.preventDefault()
    const errs = {}
    if (!name.trim()) errs.name = 'Please enter your full name.'
    if (!validateEmail(email)) errs.email = 'Enter a valid .edu.in email (e.g. you@college.edu.in)'
    if (Object.keys(errs).length) { setErrors(errs); return }
    login({ name: name.trim(), email: email.trim().toLowerCase(), role: 'student' })
    navigate('/')
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--brand-tertiary)' }}>
      <div
        className="hidden lg:flex flex-col justify-between p-2xl"
        style={{
          width: 420, flexShrink: 0,
          background: 'linear-gradient(160deg, #1e1440 0%, #3b2f7a 60%, #5250f3 100%)',
        }}
      >
        <div className="relative flex-1 flex flex-col justify-center overflow-hidden">
          <div
            className="orb-1 absolute rounded-full"
            style={{ width: 260, height: 260, top: 60, right: -80, background: 'radial-gradient(circle, rgba(130,110,255,0.4) 0%, transparent 70%)' }}
          />
          <div
            className="orb-2 absolute rounded-full"
            style={{ width: 180, height: 180, bottom: 120, left: -40, background: 'radial-gradient(circle, rgba(82,80,243,0.5) 0%, transparent 70%)' }}
          />
          <div className="relative z-10 flex flex-col gap-2xl animate-fade-up">
            <div
              className="rounded-corner-md p-lg w-fit"
              style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)' }}
            >
              <GraduationCap size={32} style={{ color: 'white' }} />
            </div>
            <div>
              <h2 style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.2, color: 'white' }}>
                Your campus,<br />your events.
              </h2>
              <p className="text-label-sm mt-lg" style={{ color: 'rgba(255,255,255,0.65)', lineHeight: 1.7 }}>
                Browse events, register instantly, and carry your QR ticket everywhere.
              </p>
            </div>
            <div className="flex flex-col gap-lg">
              {[
                { icon: BookOpen, text: 'Discover events by category' },
                { icon: Star,     text: 'Get a QR ticket in seconds' },
                { icon: Users,    text: 'See who else is attending' },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-lg">
                  <Icon size={16} style={{ color: 'rgba(255,255,255,0.7)', flexShrink: 0 }} />
                  <span className="text-label-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>{text}</span>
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
              <GraduationCap size={22} className="text-brand-primary" />
            </div>
            <h1 className="text-title text-text-primary">Student sign in</h1>
            <p className="text-label-sm text-text-secondary mt-xs">
              Use your university <strong>.edu.in</strong> email. Your email will be remembered for next time.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-lg animate-fade-up delay-100"
          >
            <InputField
              label="Full name"
              placeholder="e.g. Sara Mehta"
              value={name}
              onChange={(v) => { setName(v); setErrors((p) => ({ ...p, name: '' })) }}
            />
            {errors.name && <p className="text-label-sm text-danger -mt-md">{errors.name}</p>}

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
              Sign in as Student
            </Button>
          </form>

          <p className="text-video-title text-text-tertiary text-center animate-fade-up delay-200">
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
