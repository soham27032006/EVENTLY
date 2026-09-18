import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { api } from '../../../services/api.js'
import './WorkspaceFeedback.css'

const TAG_LABELS = {
  sessions: 'Sessions', speakers: 'Speakers', venue: 'Venue', food: 'Food',
  organization: 'Organization', timing: 'Timing', crowd: 'Crowd', value: 'Value',
}

function relTime(iso) {
  const d = new Date(iso)
  const diff = Date.now() - d
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 30) return `${days}d ago`
  return d.toLocaleDateString('en', { month: 'short', day: 'numeric' })
}

function Stars({ value, max = 5, size = 14 }) {
  return (
    <span className="wf-stars" aria-label={`${value} of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
          <path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
            fill={i < Math.round(value) ? 'var(--accent)' : 'none'}
            stroke={i < Math.round(value) ? 'var(--accent)' : 'var(--line-strong)'}
            strokeWidth="1.5"
          />
        </svg>
      ))}
    </span>
  )
}

function HorizBar({ value, max, label, count }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div className="wf-bar-row" role="img" aria-label={`${label} stars: ${count} responses, ${pct}%`}>
      <span className="wf-bar-label">{label}★</span>
      <div className="wf-bar-track">
        <div className="wf-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="wf-bar-count">{count}</span>
    </div>
  )
}

function escCsv(v) {
  const s = String(v ?? '')
  if (/[,"\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}
function exportCsv(feedbacks, eventSlug) {
  const header = ['rating', 'nps', 'tags', 'comment', 'attended', 'created_at']
  const rows = feedbacks.map((f) => [
    f.rating, f.npsScore, (f.tags || []).join(';'), f.comment || '', f.attended ? 'yes' : 'no', f.createdAt,
  ].map(escCsv).join(','))
  const csv = [header.join(','), ...rows].join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${eventSlug}-feedback.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

const PAGE_SIZE = 10

export default function WorkspaceFeedback() {
  const { event } = useOutletContext()
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(false)
  const [summary, setSummary]     = useState(null)
  const [allFeedback, setAllFeedback] = useState([])

  const [search, setSearch]       = useState('')
  const [ratingFilter, setRatingFilter] = useState(null)
  const [attendFilter, setAttendFilter] = useState(null) // null=all true=attended false=not
  const [sort, setSort]           = useState('newest')
  const [page, setPage]           = useState(1)

  function load() {
    Promise.all([
      api.feedback.summary(event.id),
      api.feedback.listByEvent(event.id),
    ]).then(([sumRes, listRes]) => {
      if (sumRes.error || listRes.error) { setError(true); setLoading(false); return }
      setSummary(sumRes.data)
      setAllFeedback(listRes.data)
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [event.id])

  if (event.status !== 'completed') {
    return (
      <div className="wf wf-not-ready">
        <p className="wf-not-ready__icon">⏳</p>
        <h2 className="wf-not-ready__heading">Feedback opens after the event ends</h2>
        <p className="wf-not-ready__line">Once the event is marked as completed, attendees can share feedback and results appear here.</p>
      </div>
    )
  }

  if (loading) return (
    <div className="wf">
      <div className="wf-skeleton-row" />
      {[1,2,3].map((i) => <div key={i} className="wf-skeleton-card" />)}
    </div>
  )
  if (error) return (
    <div className="wf wf-error">Something went wrong. <button className="btn btn--ghost btn--sm" onClick={() => { setError(false); setLoading(true); load() }}>Try again</button></div>
  )

  if (summary.responseCount === 0) {
    const feedbackUrl = `${window.location.origin}/events/${event.slug}/feedback`
    return (
      <div className="wf wf-empty">
        <h2 className="wf-empty__heading">No feedback yet</h2>
        <p className="wf-empty__line">Responses appear here once attendees share them. Send them the link to get started.</p>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => { navigator.clipboard.writeText(feedbackUrl) }}
        >
          Copy feedback link
        </button>
      </div>
    )
  }

  // apply filters
  let filtered = allFeedback
  if (search)       filtered = filtered.filter((f) => (f.comment || '').toLowerCase().includes(search.toLowerCase()))
  if (ratingFilter) filtered = filtered.filter((f) => f.rating === ratingFilter)
  if (attendFilter !== null) filtered = filtered.filter((f) => f.attended === attendFilter)

  // sort
  if (sort === 'newest')  filtered = [...filtered].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  if (sort === 'highest') filtered = [...filtered].sort((a, b) => b.rating - a.rating)
  if (sort === 'lowest')  filtered = [...filtered].sort((a, b) => a.rating - b.rating)

  const withComment    = filtered.filter((f) => f.comment)
  const withoutComment = filtered.filter((f) => !f.comment)
  const totalPages = Math.max(1, Math.ceil(withComment.length / PAGE_SIZE))
  const pageItems  = withComment.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  // rating counts for filter chips
  const ratingCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  allFeedback.forEach((f) => { ratingCounts[f.rating]++ })

  const maxDist = Math.max(...Object.values(summary.ratingDistribution))

  return (
    <div className="wf">
      {/* summary row */}
      <div className="wf-summary">
        <div className="wf-stat-card">
          <span className="wf-stat-num wf-stat-num--lime">
            {summary.responseCount > 0 ? summary.averageRating.toFixed(1) : '—'}
          </span>
          <span className="wf-stat-label">Average rating</span>
          <Stars value={summary.averageRating} />
        </div>
        <div className="wf-stat-card">
          <span className="wf-stat-num">
            {summary.responseCount > 0 ? summary.npsScore : '—'}
          </span>
          <span className="wf-stat-label">NPS</span>
          <span className="wf-stat-sub">{summary.npsBreakdown.promoters} promoters · {summary.npsBreakdown.detractors} detractors</span>
        </div>
        <div className="wf-stat-card">
          <span className="wf-stat-num">{summary.responseCount}</span>
          <span className="wf-stat-label">Responses</span>
          <span className="wf-stat-sub">of {summary.eligibleCount} registered</span>
        </div>
        <div className="wf-stat-card">
          <span className="wf-stat-num">{Math.round(summary.responseRate * 100)}%</span>
          <span className="wf-stat-label">Response rate</span>
        </div>
      </div>

      <div className="wf-two-col">
        {/* rating distribution */}
        <div className="wf-card">
          <h2 className="wf-card-heading">Rating distribution</h2>
          <div className="wf-dist">
            {[5,4,3,2,1].map((s) => (
              <HorizBar
                key={s}
                label={s}
                value={summary.ratingDistribution[s]}
                max={maxDist}
                count={summary.ratingDistribution[s]}
              />
            ))}
          </div>
        </div>

        {/* top tags */}
        <div className="wf-card">
          <h2 className="wf-card-heading">What stood out</h2>
          {summary.topTags.length === 0 ? (
            <p className="wf-no-tags">No tags yet.</p>
          ) : (
            <div className="wf-tags-list">
              {summary.topTags.slice(0, 6).map(({ tag, count }) => {
                const maxTagCount = summary.topTags[0]?.count || 1
                const pct = Math.round((count / maxTagCount) * 100)
                return (
                  <div key={tag} className="wf-tag-row" role="img" aria-label={`${TAG_LABELS[tag]}: ${count}`}>
                    <span className="wf-tag-label">{TAG_LABELS[tag] || tag}</span>
                    <div className="wf-bar-track wf-bar-track--sm">
                      <div className="wf-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="wf-tag-count">{count}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* comments region */}
      <div className="wf-comments-region">
        <div className="wf-toolbar">
          <input
            type="search"
            className="inp wf-search"
            placeholder="Search comments…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            aria-label="Search comments"
          />

          <div className="wf-filter-group" role="group" aria-label="Filter by rating">
            {[null, 5, 4, 3, 2, 1].map((r) => (
              <button
                key={r ?? 'all'}
                type="button"
                className={`chip chip--sm${ratingFilter === r ? ' chip--active' : ''}`}
                aria-pressed={ratingFilter === r}
                onClick={() => { setRatingFilter(r); setPage(1) }}
              >
                {r === null ? 'All' : `${r}★ (${ratingCounts[r]})`}
              </button>
            ))}
          </div>

          <div className="wf-filter-group" role="group" aria-label="Filter by attendance">
            {[[null, 'All'], [true, 'Attended'], [false, 'Did not attend']].map(([v, label]) => (
              <button
                key={label}
                type="button"
                className={`chip chip--sm${attendFilter === v ? ' chip--active' : ''}`}
                aria-pressed={attendFilter === v}
                onClick={() => { setAttendFilter(v); setPage(1) }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="wf-toolbar-right">
            <select
              className="inp wf-sort"
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1) }}
              aria-label="Sort comments"
            >
              <option value="newest">Newest</option>
              <option value="highest">Highest rated</option>
              <option value="lowest">Lowest rated</option>
            </select>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => exportCsv(filtered, event.slug)}
            >
              Export CSV
            </button>
          </div>
        </div>

        <p className="wf-anon-note">Responses are anonymous.</p>

        {pageItems.length === 0 ? (
          <div className="wf-no-comments">No comments match these filters.</div>
        ) : (
          <div className="wf-comment-list">
            {pageItems.map((f) => (
              <div key={f.id} className="wf-comment-card">
                <Stars value={f.rating} size={12} />
                <p className="wf-comment-text">{f.comment}</p>
                <div className="wf-comment-footer">
                  <div className="wf-comment-tags">
                    {(f.tags || []).map((t) => (
                      <span key={t} className="chip chip--xs">{TAG_LABELS[t] || t}</span>
                    ))}
                  </div>
                  <span className="wf-comment-time">{relTime(f.createdAt)}</span>
                  <span className={`wf-attend-pill${f.attended ? '' : ' wf-attend-pill--no'}`}>
                    {f.attended ? 'Attended' : 'Did not attend'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {withoutComment.length > 0 && (
          <p className="wf-no-comment-note">{withoutComment.length} more {withoutComment.length === 1 ? 'response' : 'responses'} had no comment.</p>
        )}

        {totalPages > 1 && (
          <div className="wf-pagination">
            <button type="button" className="btn btn--ghost btn--sm" disabled={page === 1} onClick={() => setPage(page - 1)}>← Prev</button>
            <span className="wf-page-label">{page} / {totalPages}</span>
            <button type="button" className="btn btn--ghost btn--sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next →</button>
          </div>
        )}
      </div>
    </div>
  )
}
