import { UsersIcon, StarIcon, LightningIcon } from '../Icons.jsx'
import './StatsStrip.css'

const stats = [
  { Icon: UsersIcon, value: '50+', label: 'Events this month' },
  { Icon: StarIcon, value: '10+', label: 'Campus communities' },
  { Icon: LightningIcon, value: '1', label: 'Amazing platform' },
]

export default function StatsStrip() {
  return (
    <section className="stats" aria-label="Evently by the numbers">
      {stats.map((s, i) => (
        <div key={s.label} className="stats__item">
          <s.Icon className="stats__icon" width="18" height="18" />
          <span className="stats__value">{s.value}</span>
          <span className="stats__label">{s.label}</span>
        </div>
      ))}
    </section>
  )
}
