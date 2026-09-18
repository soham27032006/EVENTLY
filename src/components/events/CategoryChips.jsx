import './CategoryChips.css'

export default function CategoryChips({ categories, active, onChange }) {
  return (
    <div
      className="category-chips"
      role="group"
      aria-label="Filter events by category"
    >
      {categories.map((cat) => {
        const isActive = cat === active
        return (
          <button
            key={cat}
            type="button"
            className={isActive ? 'chip chip--active' : 'chip'}
            aria-pressed={isActive}
            onClick={() => onChange(cat)}
          >
            {cat}
          </button>
        )
      })}
    </div>
  )
}
