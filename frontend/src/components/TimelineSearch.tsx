import '../styles/timeline-search.css'

interface TimelineSearchProps {
  query: string
  onQueryChange: (query: string) => void
}

function TimelineSearch({ query, onQueryChange }: TimelineSearchProps) {
  return (
    <div className="timeline-search">
      <label htmlFor="timeline-search-input" className="timeline-search__label">
        Sök händelser
      </label>
      <input
        id="timeline-search-input"
        type="search"
        className="timeline-search__input"
        placeholder="Sök..."
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        aria-label="Sök händelser på titel"
      />
    </div>
  )
}

export default TimelineSearch
