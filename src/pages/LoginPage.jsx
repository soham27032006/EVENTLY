import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { users } from '../mock/users.js'
import { api } from '../services/api.js'
import './LoginPage.css'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const returnTo = searchParams.get('return')
  const [selectedRole, setSelectedRole] = useState('student')

  const filtered = users.filter((u) => u.role === selectedRole)

  function handleLogin(userId) {
    login(userId)
    navigate(returnTo || '/dashboard')
  }

  function handleReset() {
    const confirmed = window.confirm(
      'Reset all demo data? This will log you out and clear all saved state. This cannot be undone during a live presentation.',
    )
    if (confirmed) {
      api.__resetDemoData()
      window.location.reload()
    }
  }

  return (
    <div className="login-page">
      <div className="login-page__inner">
        <div className="login-page__header">
          <h1 className="login-page__title">Demo login</h1>
          <p className="login-page__sub">
            No passwords — pick a persona to explore both sides of Evently.
          </p>
        </div>

        <div className="login-page__toggle" role="group" aria-label="Select role">
          <button
            type="button"
            className={selectedRole === 'student' ? 'chip chip--active' : 'chip'}
            aria-pressed={selectedRole === 'student'}
            onClick={() => setSelectedRole('student')}
          >
            Student
          </button>
          <button
            type="button"
            className={selectedRole === 'organizer' ? 'chip chip--active' : 'chip'}
            aria-pressed={selectedRole === 'organizer'}
            onClick={() => setSelectedRole('organizer')}
          >
            Organizer
          </button>
        </div>

        <div className="login-page__grid">
          {filtered.map((u) => (
            <button
              key={u.id}
              type="button"
              className="persona-card"
              onClick={() => handleLogin(u.id)}
            >
              <div className="persona-card__avatar" aria-hidden="true">
                {u.initial}
              </div>
              <div className="persona-card__info">
                <span className="persona-card__name">{u.name}</span>
                <span className="persona-card__email">{u.email}</span>
              </div>
              <span className="persona-card__role-pill">{u.role}</span>
            </button>
          ))}
        </div>

        <div className="login-page__reset">
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            onClick={handleReset}
          >
            Reset demo data
          </button>
        </div>
      </div>
    </div>
  )
}
