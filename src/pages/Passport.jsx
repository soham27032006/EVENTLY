import { Link } from 'react-router-dom'
import { Button, Badge } from '@figma/astraui'
import { Award, Printer, CalendarDays, Hourglass, TrendingUp } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCertificates } from '../context/CertificatesContext'
import { useRegistrations } from '../context/RegistrationsContext'
import { formatCheckInTime } from '../utils/checkIn'

// Activity Passport: built only from certificates the student imported (issued by
// organisers from real check-ins). Registrations appear only in the unverified
// "Awaiting certificate" list, which is never printed.
export default function Passport() {
  const { user } = useAuth()
  const { certificates } = useCertificates()
  const { getUserRegistrations } = useRegistrations()

  if (user?.role !== 'student') {
    return (
      <div className="p-2xl max-w-2xl mx-auto flex flex-col items-center gap-lg text-center">
        <p className="text-label text-text-secondary">The Activity Passport is for student accounts.</p>
      </div>
    )
  }

  const startOfToday = new Date().setHours(0, 0, 0, 0)
  const isPast = (d) => {
    const t = Date.parse(d)
    return Number.isFinite(t) && t < startOfToday
  }
  const awaiting = getUserRegistrations(user.email, user.role).filter(
    r => isPast(r.eventDate) && !certificates.some(c => c.eventId === r.eventId)
  )

  const byCategory = Object.entries(
    certificates.reduce((acc, c) => {
      const cat = c.category || 'Other'
      acc[cat] = (acc[cat] ?? 0) + 1
      return acc
    }, {})
  ).sort((a, b) => b[1] - a[1])
  const first = certificates[0]
  const latest = certificates[certificates.length - 1]

  return (
    <div className="p-2xl max-w-4xl mx-auto flex flex-col gap-2xl animate-fade-up">
      <div className="print-area flex flex-col gap-2xl">
        <div className="flex items-start justify-between gap-lg">
          <div>
            <h1 className="text-title text-text-primary">Activity Passport</h1>
            <p className="text-label-sm text-text-secondary mt-xs">
              Events you attended, from certificates issued by organisers.
            </p>
            <p className="text-label-sm text-text-tertiary mt-xs">{user.name} · {user.email}</p>
          </div>
          <Button
            variant="neutral"
            className="no-print"
            iconStart={<Printer size={16} />}
            disabled={certificates.length === 0}
            onClick={() => window.print()}
          >
            Print transcript
          </Button>
        </div>

        {certificates.length === 0 ? (
          <div
            className="bg-surface-bg rounded-corner-lg p-2xl flex flex-col items-center gap-lg text-center"
            style={{ border: '2px dashed var(--border-primary)' }}
          >
            <div className="rounded-corner-lg p-xl" style={{ background: 'var(--brand-tertiary)' }}>
              <Award size={28} className="text-brand-primary" />
            </div>
            <div>
              <p className="text-label text-text-primary font-semibold">No certificates yet</p>
              <p className="text-label-sm text-text-secondary mt-xs" style={{ maxWidth: 460, lineHeight: 1.6 }}>
                Certificates come from organisers. After you're checked in at an event, ask the organiser for your
                certificate link or QR, open it, and tap “Add to my Activity Passport”.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-lg" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {[
                { icon: TrendingUp, label: 'Events attended', value: certificates.length },
                { icon: CalendarDays, label: 'First event', value: first.eventTitle, sub: first.eventDate },
                { icon: CalendarDays, label: 'Latest event', value: latest.eventTitle, sub: latest.eventDate },
              ].map(({ icon: Icon, label, value, sub }) => (
                <div key={label} className="print-keep bg-surface-bg rounded-corner-lg p-xl flex flex-col gap-md card-lift-static">
                  <div className="flex items-center justify-between">
                    <span className="text-label-sm text-text-secondary">{label}</span>
                    <div className="rounded-corner-md p-sm" style={{ background: 'var(--brand-tertiary)' }}>
                      <Icon size={15} className="text-brand-primary" />
                    </div>
                  </div>
                  {typeof value === 'number' ? (
                    <p className="text-text-primary font-bold" style={{ fontSize: '2rem', lineHeight: 1 }}>{value}</p>
                  ) : (
                    <div>
                      <p className="text-label text-text-primary font-semibold">{value}</p>
                      <p className="text-video-title text-text-tertiary mt-xs">{sub}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="print-keep bg-surface-bg rounded-corner-lg p-xl" style={{ border: '1px solid var(--border-primary)' }}>
              <p className="text-label-sm text-text-secondary mb-md">By category</p>
              <div className="flex flex-wrap gap-sm">
                {byCategory.map(([cat, n]) => (
                  <Badge key={cat} label={`${cat} · ${n}`} variant="brand" />
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-label text-text-primary font-semibold mb-lg flex items-center gap-sm">
                <Award size={16} className="text-text-secondary" />
                Attended events
              </h2>
              <div className="flex flex-col gap-md">
                {certificates.map(c => (
                  <div
                    key={c.cid}
                    className="print-keep bg-surface-bg rounded-corner-lg p-lg flex items-center gap-lg"
                    style={{ border: '1px solid var(--border-primary)' }}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-label-sm text-text-primary font-semibold">{c.eventTitle}</p>
                      <p className="text-video-title text-text-tertiary">
                        {c.eventDate}{c.category ? ` · ${c.category}` : ''}
                      </p>
                      <p className="text-video-title text-text-secondary">Checked in {formatCheckInTime(c.checkedInAt)}</p>
                      <p className="text-video-title text-text-tertiary font-mono">{c.cid}</p>
                    </div>
                    <Link
                      className="no-print text-video-title text-brand-primary hover:underline flex-shrink-0"
                      to={`/verify#c=${c.payload}`}
                    >
                      Verify
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {awaiting.length > 0 && (
        <div className="no-print">
          <h2 className="text-label text-text-primary font-semibold flex items-center gap-sm">
            <Hourglass size={16} className="text-text-secondary" />
            Awaiting certificate
          </h2>
          <p className="text-label-sm text-text-secondary mt-xs mb-lg">
            Past registrations without a certificate. These aren't verified attendance.
          </p>
          <div className="flex flex-col gap-md">
            {awaiting.map(r => (
              <div
                key={r.id}
                className="bg-surface-bg rounded-corner-lg p-lg flex items-center gap-lg"
                style={{ border: '1px dashed var(--border-primary)' }}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-label-sm text-text-primary font-semibold">{r.eventTitle}</p>
                  <p className="text-video-title text-text-tertiary">{r.eventDate}</p>
                  <p className="text-video-title text-text-secondary mt-xs">Ask the organiser for your certificate link</p>
                </div>
                <Badge label="Not verified" variant="default" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
