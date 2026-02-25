import { TimelineEventData } from '../types'
import '../styles/timeline-event.css'

interface TimelineEventProps {
  event: TimelineEventData
  index: number
  isSelected: boolean
  onToggle: () => void
  style: React.CSSProperties
}

function toSlug(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

const CATEGORY_COLORS: Record<string, string> = {
  politik: 'var(--cat-politik)',
  kultur: 'var(--cat-kultur)',
  vetenskap: 'var(--cat-vetenskap)',
  teknik: 'var(--cat-teknik)',
  sport: 'var(--cat-sport)',
  krig: 'var(--cat-krig)',
  halsa: 'var(--cat-halsa)',
}

function TimelineEvent({ event, index, isSelected, onToggle, style }: TimelineEventProps) {
  const categorySlug = toSlug(event.category)
  const dotColor = CATEGORY_COLORS[categorySlug] || 'var(--cat-default)'
  const position = index % 2 === 0 ? 'above' : 'below'

  return (
    <button
      type="button"
      className={`timeline-dot ${isSelected ? 'timeline-dot--selected' : ''} timeline-dot--${position}`}
      style={{ ...style, '--dot-color': dotColor } as React.CSSProperties}
      onClick={onToggle}
      aria-label={`${event.title} - ${event.startDate}`}
      aria-expanded={isSelected}
      aria-controls={`event-detail-${event.id}`}
      title={event.title}
    >
      <span className="timeline-dot__circle" />
    </button>
  )
}

export default TimelineEvent
