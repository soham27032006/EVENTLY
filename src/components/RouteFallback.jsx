// Shown while a lazily loaded page chunk downloads. Uses the existing
// .skeleton shimmer from index.css.
export default function RouteFallback() {
  return (
    <div className="p-2xl flex flex-col gap-lg" role="status" aria-label="Loading">
      <div className="skeleton" style={{ height: 32, width: 240 }} />
      <div className="skeleton" style={{ height: 16, width: 360, maxWidth: '100%' }} />
      <div className="skeleton" style={{ height: 200 }} />
    </div>
  )
}
