import { Link } from 'react-router-dom'

// Fallback for paths inside the app shell that match no route, so <main> is never blank.
export default function NotFound() {
  return (
    <div className="p-2xl flex flex-col items-center gap-lg text-center">
      <h1 className="text-heading text-text-primary">Page not found</h1>
      <Link to="/" className="text-label-sm text-brand-primary hover:underline">Back to home</Link>
    </div>
  )
}
