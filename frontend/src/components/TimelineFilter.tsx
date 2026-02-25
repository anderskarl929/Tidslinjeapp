import '../styles/timeline-filter.css'

interface TimelineFilterProps {
  categories: string[]
  selectedCategories: Set<string>
  onToggle: (category: string) => void
}

function toSlug(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function TimelineFilter({ categories, selectedCategories, onToggle }: TimelineFilterProps) {
  if (categories.length === 0) return null

  return (
    <fieldset className="timeline-filter" aria-label="Filtrera efter kategori">
      <legend className="timeline-filter__legend">Kategorier</legend>
      <div className="timeline-filter__options">
        {categories.map(cat => (
          <label key={cat} className="timeline-filter__option">
            <input
              type="checkbox"
              checked={selectedCategories.has(cat)}
              onChange={() => onToggle(cat)}
              className="timeline-filter__checkbox"
            />
            <span className={`timeline-filter__label timeline-filter__label--${toSlug(cat)}`}>
              {cat}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default TimelineFilter
