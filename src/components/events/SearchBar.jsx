import { useRef, useState } from 'react'
import { SearchIcon, CalendarIcon, GridIcon, ChevronDownIcon, ArrowUpRight } from '../Icons.jsx'
import './SearchBar.css'

export default function SearchBar() {
  const [date, setDate] = useState('')
  const [category, setCategory] = useState('')
  const dateRef = useRef(null)

  const displayDate = date
    ? new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Choose date'

  const displayCategory = category || 'All categories'

  return (
    <form
      className="search-bar"
      onSubmit={(e) => e.preventDefault()}
      role="search"
    >
      <div className="search-bar__field search-bar__field--grow">
        <label className="visually-hidden" htmlFor="search-query">
          Search events
        </label>
        <SearchIcon className="search-bar__icon" />
        <input
          id="search-query"
          className="search-bar__input"
          type="search"
          placeholder="Search events..."
        />
      </div>

      <div className="search-bar__divider" aria-hidden="true" />

      <div className="search-bar__field search-bar__field--picker">
        <CalendarIcon className="search-bar__icon" />
        <button
          type="button"
          className="search-bar__pick-btn"
          onClick={() => dateRef.current?.showPicker?.()}
          aria-label="Choose date"
        >
          <span className={date ? 'search-bar__pick-value' : 'search-bar__pick-placeholder'}>
            {displayDate}
          </span>
          <ChevronDownIcon className="search-bar__chevron" />
        </button>
        <input
          ref={dateRef}
          type="date"
          className="search-bar__date-hidden"
          onChange={(e) => setDate(e.target.value)}
          tabIndex={-1}
          aria-hidden="true"
        />
      </div>

      <div className="search-bar__divider" aria-hidden="true" />

      <div className="search-bar__field search-bar__field--picker">
        <GridIcon className="search-bar__icon" />
        <button
          type="button"
          className="search-bar__pick-btn"
          aria-label="Choose category"
        >
          <span className={category ? 'search-bar__pick-value' : 'search-bar__pick-placeholder'}>
            {displayCategory}
          </span>
          <ChevronDownIcon className="search-bar__chevron" />
        </button>
      </div>

      <button type="submit" className="btn btn--primary search-bar__submit">
        Find events
        <ArrowUpRight width="16" height="16" />
      </button>
    </form>
  )
}
