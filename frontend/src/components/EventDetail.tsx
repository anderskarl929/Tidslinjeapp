import { TimelineEventData } from '../types'
import { formatDate } from '../utils/formatDate'
import '../styles/event-detail.css'

interface EventDetailProps {
  event: TimelineEventData
  position: 'above' | 'below'
}

function isSafeImageUrl(url: string): boolean {
  if (url.startsWith('/')) return true
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trimEnd() + '...'
}

function EventDetail({ event, position }: EventDetailProps) {
  const showImage = event.media?.url && isSafeImageUrl(event.media.url)

  return (
    <div
      className={`event-card event-card--${position}`}
      id={`event-detail-${event.id}`}
      role="region"
      aria-label={`Detaljer för ${event.title}`}
    >
      {showImage && (
        <div className="event-card__media">
          <img
            src={event.media!.url}
            alt={event.media!.alt || event.title}
            className="event-card__image"
            loading="lazy"
          />
        </div>
      )}
      <div className="event-card__body">
        <h3 className="event-card__title">{event.title}</h3>
        <time className="event-card__date" dateTime={event.startDate}>
          {formatDate(event.startDate, event.datePrecision)}
        </time>
        <p className="event-card__desc">{truncate(event.description, 120)}</p>
      </div>
    </div>
  )
}

export default EventDetail
