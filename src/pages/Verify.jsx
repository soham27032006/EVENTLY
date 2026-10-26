import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, Badge } from '@figma/astraui'
import { GraduationCap, ShieldCheck, ShieldAlert, Printer, Award } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCheckIns } from '../context/CheckInsContext'
import { useCertificates } from '../context/CertificatesContext'
import { decodeCertificate } from '../utils/certificate'
import { formatCheckInTime } from '../utils/checkIn'

// Public page (no login). The payload comes from the URL hash and is untrusted:
// decodeCertificate validates it, and every field is rendered as plain text.

const INVALID = {
  empty: ['No certificate in this link', 'This verify link is missing its certificate data. Ask the organiser to send it again.'],
  unrecognised: ['Not an Evently certificate', "This link doesn't contain an Evently certificate."],
  malformed: ['Unreadable certificate', 'The link is incomplete or damaged.'],
  'unsupported-version': ['Unreadable certificate', 'Made by a newer version of Evently. Refresh this page.'],
  tampered: [
    'Certificate failed the integrity check',
    "Something in this link was changed or corrupted, so its details can't be trusted.",
  ],
}

const IMPORT_ERRORS = {
  'signed-out': 'Sign in as a student to add this certificate.',
  organiser: 'Only student accounts have an Activity Passport.',
}

function Row({ label, value, mono }) {
  return (
    <div className="flex items-start justify-between gap-lg">
      <span className="text-video-title text-text-tertiary flex-shrink-0">{label}</span>
      <span className={`text-label-sm text-text-primary text-right${mono ? ' font-mono' : ''}`} style={{ overflowWrap: 'anywhere' }}>
        {value}
      </span>
    </div>
  )
}

export default function Verify() {
  const navigate = useNavigate()
  const { pathname, hash } = useLocation()
  const { user } = useAuth()
  const { getCheckIn, getIssuedCertificate } = useCheckIns()
  const { hasCertificate, importCertificate } = useCertificates()
  const [importNote, setImportNote] = useState('')

  const payload = new URLSearchParams(hash.replace(/^#/, '')).get('c') ?? ''
  const result = useMemo(() => decodeCertificate(payload), [payload])
  const cert = result.ok ? result.cert : null

  // Only the issuing device holds both records, so only it can show "Confirmed".
  // The link must be byte-identical to the payload this device issued: the
  // checksum salt is public, so an edited name/title with a recomputed checksum
  // keeps the same cid and would otherwise still look confirmed.
  const ci = cert ? getCheckIn(cert.eventId, cert.ticketCode) : null
  const confirmed =
    !!ci &&
    String(ci.email ?? '').toLowerCase() === cert.email &&
    getIssuedCertificate(cert.eventId, cert.ticketCode)?.payload === payload.trim()

  const handleImport = () => {
    const res = importCertificate(payload)
    if (!res.ok) setImportNote(IMPORT_ERRORS[res.reason] ?? INVALID[res.reason]?.[1] ?? "Couldn't add this certificate.")
  }

  let passportControl = null
  if (cert && user?.role !== 'organiser') {
    if (!user) {
      passportControl = (
        <div className="flex flex-col gap-xs">
          <Button
            variant="primary"
            iconStart={<Award size={16} />}
            onClick={() => navigate('/login/student', { state: { from: pathname + hash } })}
          >
            Add to my Activity Passport
          </Button>
          <p className="text-video-title text-text-tertiary">You'll sign in as a student first.</p>
        </div>
      )
    } else if (hasCertificate(cert.cid)) {
      passportControl = (
        <div className="flex items-center gap-md">
          <Badge label="In your passport" variant="success" />
          <Link to="/passport" className="text-label-sm text-brand-primary hover:underline">Open passport</Link>
        </div>
      )
    } else if (cert.email !== String(user.email ?? '').trim().toLowerCase()) {
      passportControl = (
        <p className="text-label-sm" role="alert" style={{ color: 'var(--danger)', maxWidth: 420 }}>
          This certificate belongs to {cert.email}. You're signed in as {user.email}. Sign in with that account to add it.
        </p>
      )
    } else {
      passportControl = (
        <div className="flex flex-col gap-xs">
          <Button variant="primary" iconStart={<Award size={16} />} onClick={handleImport}>
            Add to my Activity Passport
          </Button>
          {importNote && <p className="text-video-title" role="status" style={{ color: 'var(--danger)' }}>{importNote}</p>}
        </div>
      )
    }
  }

  const [invalidTitle, invalidMessage] = cert ? [] : INVALID[result.reason] ?? INVALID.malformed

  return (
    <div className="min-h-screen bg-brand-tertiary p-2xl flex flex-col items-center gap-xl animate-fade-up">
      <header className="no-print w-full flex items-center justify-between" style={{ maxWidth: 640 }}>
        <div className="flex items-center gap-sm">
          <GraduationCap size={24} className="text-brand-primary" />
          <span className="text-label text-text-primary font-bold">Evently</span>
        </div>
        <Link to="/" className="text-label-sm text-brand-primary hover:underline">Open Evently</Link>
      </header>

      <main
        className="print-area print-keep w-full bg-surface-bg rounded-corner-lg p-2xl flex flex-col gap-xl"
        style={{ maxWidth: 640, border: '1px solid var(--border-primary)' }}
      >
        {cert ? (
          <>
            <div className="flex flex-col items-center gap-md text-center">
              <Award size={40} className="text-brand-primary" />
              <h1 className="text-title text-text-primary">Certificate of attendance</h1>
              <p className="text-label text-text-secondary" style={{ lineHeight: 1.6 }}>
                This certifies that <strong className="text-text-primary">{cert.name}</strong> attended{' '}
                <strong className="text-text-primary">{cert.eventTitle}</strong>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-sm">
                <ShieldCheck size={18} style={{ color: 'var(--success)' }} aria-hidden="true" />
                <Badge label="Integrity check passed" variant="success" />
                {confirmed && <Badge label="Confirmed by issuer's check-in record" variant="brand" />}
              </div>
            </div>

            <div className="bg-bg-faint rounded-corner-md p-lg flex flex-col gap-sm">
              <Row label="Event date" value={cert.eventDate} />
              {cert.category && <Row label="Category" value={cert.category} />}
              <Row label="Checked in" value={formatCheckInTime(cert.checkedInAt)} />
              <Row label="Issued" value={formatCheckInTime(cert.issuedAt)} />
              {cert.issuer && <Row label="Issued by" value={cert.issuer} />}
              <Row label="Ticket" value={cert.ticketCode} mono />
              <Row label="Certificate ID" value={cert.cid} mono />
              <Row label="Email" value={cert.email} />
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-md text-center" role="alert">
            <ShieldAlert size={40} style={{ color: 'var(--danger)' }} aria-hidden="true" />
            <Badge label="Not valid" variant="danger" />
            <h1 className="text-heading text-text-primary">{invalidTitle}</h1>
            <p className="text-label-sm text-text-secondary" style={{ lineHeight: 1.6, maxWidth: 420 }}>{invalidMessage}</p>
          </div>
        )}

        <p className="text-video-title text-text-tertiary text-center" style={{ lineHeight: 1.6 }}>
          Integrity-checked, not cryptographically signed yet. This check detects edits and corruption, but it doesn't
          prove who issued the certificate. Signed verification needs a server and is planned for Phase 3.
        </p>
      </main>

      {cert && (
        <div className="no-print w-full flex flex-wrap items-start justify-between gap-lg" style={{ maxWidth: 640 }}>
          <Button variant="neutral" iconStart={<Printer size={16} />} onClick={() => window.print()}>
            Print certificate
          </Button>
          {passportControl}
        </div>
      )}
    </div>
  )
}
