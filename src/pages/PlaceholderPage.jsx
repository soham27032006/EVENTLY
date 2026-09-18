import { Link } from 'react-router-dom'
import './PlaceholderPage.css'

export default function PlaceholderPage({ title, line }) {
  return (
    <div className="page placeholder">
      <div className="empty-state placeholder__inner">
        <h1 className="placeholder__title">{title}</h1>
        <p className="empty-state__line">{line}</p>
        <Link to="/" className="btn btn--primary">
          Back to discover
        </Link>
      </div>
    </div>
  )
}
