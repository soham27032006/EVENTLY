import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { GraduationCap, ShieldCheck, ShieldAlert, Printer, Award, BadgeCheck, ArrowRight, Trophy, Info } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCheckIns } from '../context/CheckInsContext'
import { useCertificates } from '../context/CertificatesContext'
import { decodeCertificate, awardTier } from '../utils/certificate'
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

const SEAL_COLORS = {
  gold: ['#f9e08b', '#d4a017', '#8a6410'],
  silver: ['#f1f3f7', '#a9b0bd', '#5d6573'],
  bronze: ['#f2c39b', '#c07a43', '#7a4420'],
  purple: ['#c4b5fd', '#7c5cf5', '#3f2fa8'],
}

// 24-point rosette behind the seal disc.
const ROSETTE = Array.from({ length: 48 }, (_, i) => {
  const r = i % 2 === 0 ? 50 : 43
  const a = (Math.PI * i) / 24
  return `${(60 + r * Math.sin(a)).toFixed(2)},${(60 - r * Math.cos(a)).toFixed(2)}`
}).join(' ')

function Seal({ tier, award }) {
  const [light, mid, dark] = SEAL_COLORS[tier]
  return (
    <svg className="cv-seal" viewBox="0 0 120 150" aria-hidden="true">
      <defs>
        <linearGradient id="cv-seal-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="0.55" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id="cv-ribbon-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      <path d="M38 92 L24 146 L40 136 L50 150 L60 100 Z" fill="url(#cv-ribbon-grad)" />
      <path d="M82 92 L96 146 L80 136 L70 150 L60 100 Z" fill="url(#cv-ribbon-grad)" />
      <polygon points={ROSETTE} fill="url(#cv-seal-grad)" />
      <circle cx="60" cy="60" r="36" fill="none" stroke={light} strokeWidth="1.5" strokeDasharray="2 3" />
      <circle cx="60" cy="60" r="31" fill="url(#cv-seal-grad)" stroke={dark} strokeWidth="1" />
      <text x="60" y="56" textAnchor="middle" className="cv-seal-text" fill={dark}>{award ? 'AWARD' : 'EVENTLY'}</text>
      <text x="60" y="70" textAnchor="middle" className="cv-seal-sub" fill={dark}>{award ? 'OF MERIT' : 'VERIFIED'}</text>
    </svg>
  )
}

function Row({ label, value, mono }) {
  return (
    <div className="cv-row">
      <dt>{label}</dt>
      <dd className={mono ? 'cv-mono' : undefined}>{value}</dd>
    </div>
  )
}

function Logo() {
  return (
    <span className="cv-logo">
      <span className="pr-logo-mark"><GraduationCap size={20} aria-hidden="true" /></span>
      <span>Event<span className="act-accent">ly</span></span>
    </span>
  )
}

export default function Verify() {
  const navigate = useNavigate()
  const { pathname, hash } = useLocation()
  const { user } = useAuth()
  const { getCheckIn, getIssuedCertificate, getAwardCertificate, getDesign } = useCheckIns()
  const { hasCertificate, importCertificate } = useCertificates()
  const [importNote, setImportNote] = useState('')

  const payload = new URLSearchParams(hash.replace(/^#/, '')).get('c') ?? ''
  const result = useMemo(() => decodeCertificate(payload), [payload])
  const cert = result.ok ? result.cert : null
  const isAward = cert?.type === 'award'

  // Only the issuing device holds both records, so only it can show "Confirmed".
  // The link must be byte-identical to the payload this device issued: the
  // checksum salt is public, so an edited name/title with a recomputed checksum
  // keeps the same cid and would otherwise still look confirmed.
  const ci = cert ? getCheckIn(cert.eventId, cert.ticketCode) : null
  const issuedRecord = cert ? (isAward ? getAwardCertificate : getIssuedCertificate)(cert.eventId, cert.ticketCode) : null
  const confirmed =
    !!ci &&
    String(ci.email ?? '').toLowerCase() === cert.email &&
    issuedRecord?.payload === payload.trim()

  // Custom designs only exist in the browser that uploaded them.
  const design = isAward && cert.designId ? getDesign(cert.designId) : null
  const tier = isAward ? awardTier(cert.awardTitle) : 'purple'

  const handleImport = () => {
    const res = importCertificate(payload)
    if (!res.ok) setImportNote(IMPORT_ERRORS[res.reason] ?? INVALID[res.reason]?.[1] ?? "Couldn't add this certificate.")
  }

  let passportControl = null
  if (cert && user?.role !== 'organiser') {
    if (!user) {
      passportControl = (
        <div className="cv-passport">
          <button
            type="button"
            className="cv-btn cv-btn-primary"
            onClick={() => navigate('/login/student', { state: { from: pathname + hash } })}
          >
            <Award size={16} aria-hidden="true" /> Add to my Activity Passport
          </button>
          <p className="cv-hint">You'll sign in as a student first.</p>
        </div>
      )
    } else if (hasCertificate(cert.cid)) {
      passportControl = (
        <div className="cv-passport cv-passport-row">
          <span className="cv-chip cv-chip-success"><BadgeCheck size={14} aria-hidden="true" /> In your passport</span>
          <Link to="/passport" className="cv-link">Open passport <ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
      )
    } else if (cert.email !== String(user.email ?? '').trim().toLowerCase()) {
      passportControl = (
        <p className="cv-error" role="alert">
          This certificate belongs to {cert.email}. You're signed in as {user.email}. Sign in with that account to add it.
        </p>
      )
    } else {
      passportControl = (
        <div className="cv-passport">
          <button type="button" className="cv-btn cv-btn-primary" onClick={handleImport}>
            <Award size={16} aria-hidden="true" /> Add to my Activity Passport
          </button>
          {importNote && <p className="cv-error" role="status">{importNote}</p>}
        </div>
      )
    }
  }

  const [invalidTitle, invalidMessage] = cert ? [] : INVALID[result.reason] ?? INVALID.malformed

  const sheetBody = cert && (
    <div className="cv-sheet-body">
      <p className="cv-sheet-brand">Evently · Campus Events</p>
      <p className="cv-sheet-eyebrow">Certificate of</p>
      <h1 className="cv-sheet-title">{isAward ? 'Achievement' : 'Attendance'}</h1>
      <p className="cv-sheet-lead">This certifies that</p>
      <p className="cv-sheet-name">{cert.name}</p>
      {isAward ? (
        <>
          <p className="cv-sheet-lead">has been awarded</p>
          <p className={`cv-award-ribbon cv-tier-${tier}`}>
            <Trophy size={16} aria-hidden="true" /> {cert.awardTitle}
          </p>
          <p className="cv-sheet-lead">at</p>
        </>
      ) : (
        <p className="cv-sheet-lead">attended</p>
      )}
      <p className="cv-sheet-event">{cert.eventTitle}</p>
      {isAward && cert.awardNote && <p className="cv-sheet-note">“{cert.awardNote}”</p>}

      <div className="cv-sheet-foot">
        <div className="cv-sign">
          <span className="cv-sign-value">{cert.eventDate}</span>
          <span className="cv-sign-line" />
          <span className="cv-sign-label">Event date</span>
        </div>
        <Seal tier={tier} award={isAward} />
        <div className="cv-sign">
          <span className="cv-sign-value cv-sign-script">{cert.issuer || 'Organiser'}</span>
          <span className="cv-sign-line" />
          <span className="cv-sign-label">Issued by</span>
        </div>
      </div>
      <p className="cv-sheet-id">
        Certificate ID <span className="cv-mono">{cert.cid}</span> · Verify at evently /verify
      </p>
    </div>
  )

  return (
    <div className="cv-page">
      <header className="cv-top no-print">
        <Logo />
        <Link to="/" className="pr-open">Open Evently <ArrowRight size={14} aria-hidden="true" /></Link>
      </header>

      {cert ? (
        <main className="cv-main animate-fade-up">
          <article
            className={`print-area print-keep cv-sheet cv-tier-${tier}${design ? ' cv-sheet-design' : ''}`}
            aria-label={isAward ? 'Certificate of achievement' : 'Certificate of attendance'}
          >
            {design ? (
              <>
                <img className="cv-design-img" src={design.dataUrl} alt="" />
                <div className="cv-design-panel">{sheetBody}</div>
              </>
            ) : (
              <>
                <span className="cv-frame" aria-hidden="true" />
                <span className="cv-corner cv-corner-tl" aria-hidden="true" />
                <span className="cv-corner cv-corner-tr" aria-hidden="true" />
                <span className="cv-corner cv-corner-bl" aria-hidden="true" />
                <span className="cv-corner cv-corner-br" aria-hidden="true" />
                {sheetBody}
              </>
            )}
          </article>

          <div className="cv-actions no-print">
            <button type="button" className="cv-btn cv-btn-outline" onClick={() => window.print()}>
              <Printer size={16} aria-hidden="true" /> Print certificate
            </button>
            {passportControl}
          </div>

          <section className="cv-card no-print" aria-labelledby="cv-verify-title">
            <div className="cv-card-head">
              <span className="cv-card-tile cv-card-tile-ok"><ShieldCheck size={22} aria-hidden="true" /></span>
              <div>
                <h2 id="cv-verify-title" className="cv-card-title">Verification</h2>
                <div className="cv-chips">
                  <span className="cv-chip cv-chip-success"><ShieldCheck size={14} aria-hidden="true" /> Integrity check passed</span>
                  {confirmed && (
                    <span className="cv-chip cv-chip-brand"><BadgeCheck size={14} aria-hidden="true" /> Confirmed by issuer's check-in record</span>
                  )}
                  {isAward && <span className={`cv-chip cv-chip-${tier}`}><Trophy size={14} aria-hidden="true" /> {cert.awardTitle}</span>}
                </div>
              </div>
            </div>

            <dl className="cv-details">
              <Row label="Event date" value={cert.eventDate} />
              {cert.category && <Row label="Category" value={cert.category} />}
              {isAward && <Row label="Award" value={cert.awardTitle} />}
              <Row label="Checked in" value={formatCheckInTime(cert.checkedInAt)} />
              <Row label="Issued" value={formatCheckInTime(cert.issuedAt)} />
              {cert.issuer && <Row label="Issued by" value={cert.issuer} />}
              <Row label="Ticket" value={cert.ticketCode} mono />
              <Row label="Certificate ID" value={cert.cid} mono />
              <Row label="Email" value={cert.email} />
            </dl>

            <p className="cv-disclaimer">
              <Info size={14} aria-hidden="true" />
              <span>
                Integrity-checked, not cryptographically signed yet. This check detects edits and corruption, but it doesn't
                prove who issued the certificate. Signed verification needs a server and is planned for Phase 3.
              </span>
            </p>
          </section>
        </main>
      ) : (
        <main className="cv-main animate-fade-up">
          <section className="cv-card cv-invalid" role="alert">
            <span className="cv-card-tile cv-card-tile-bad"><ShieldAlert size={30} aria-hidden="true" /></span>
            <span className="cv-chip cv-chip-danger">Not valid</span>
            <h1 className="cv-invalid-title">{invalidTitle}</h1>
            <p className="cv-invalid-text">{invalidMessage}</p>
            <p className="cv-disclaimer cv-disclaimer-center">
              Integrity-checked, not cryptographically signed yet. This check detects edits and corruption, but it doesn't
              prove who issued the certificate.
            </p>
            <Link to="/" className="cv-btn cv-btn-outline">Go to Evently</Link>
          </section>
        </main>
      )}
    </div>
  )
}
