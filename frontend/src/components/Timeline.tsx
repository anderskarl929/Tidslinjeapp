import { useState, useCallback, useMemo, useRef, useEffect, type KeyboardEvent } from 'react'
import { TimelineEventData } from '../types'
import TimelineEvent from './TimelineEvent'
import EventDetail from './EventDetail'
import '../styles/timeline.css'

interface TimelineProps {
  events: TimelineEventData[]
  zoomLevel: number
  fixedMinYear?: number
  fixedMaxYear?: number
}

function getYear(dateStr: string): number {
  const match = dateStr.match(/^(\d{4})/)
  return match ? parseInt(match[1], 10) : new Date().getFullYear()
}

function getDateFraction(dateStr: string): number {
  const parts = dateStr.split('-')
  const month = parts[1] ? parseInt(parts[1], 10) - 1 : 0
  const day = parts[2] ? parseInt(parts[2], 10) - 1 : 0
  return (month * 30 + day) / 365
}

function Timeline({ events, zoomLevel, fixedMinYear, fixedMaxYear }: TimelineProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())
  const [containerWidth, setContainerWidth] = useState(0)
  const scrollRef = useRef<HTMLDivElement>(null)

  const handleToggle = useCallback((id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => a.startDate.localeCompare(b.startDate))
  }, [events])

  const { minYear, maxYear, yearMarkers } = useMemo(() => {
    if (fixedMinYear != null && fixedMaxYear != null) {
      // Fixed range for focus timelines — show every year
      const markers: number[] = []
      for (let y = fixedMinYear; y <= fixedMaxYear; y++) {
        markers.push(y)
      }
      return { minYear: fixedMinYear, maxYear: fixedMaxYear, yearMarkers: markers }
    }

    if (sortedEvents.length === 0) {
      const now = new Date().getFullYear()
      return { minYear: now - 10, maxYear: now + 10, yearMarkers: [] as number[] }
    }
    const years = sortedEvents.map(e => getYear(e.startDate))
    const min = Math.floor(Math.min(...years) / 10) * 10
    const max = Math.ceil((Math.max(...years) + 1) / 10) * 10
    const markers: number[] = []
    for (let y = min; y <= max; y += 10) {
      markers.push(y)
    }
    return { minYear: min, maxYear: max, yearMarkers: markers }
  }, [sortedEvents, fixedMinYear, fixedMaxYear])

  // Measure container width for full-width focus timelines
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width)
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const padding = 80
  const isFixedRange = fixedMinYear != null && fixedMaxYear != null
  const yearSpan = maxYear - minYear

  // For fixed ranges, fill the entire container width
  const pixelsPerYear = isFixedRange && containerWidth > 0 && yearSpan > 0
    ? (containerWidth - padding * 2) / yearSpan
    : 60 * zoomLevel

  const totalWidth = isFixedRange && containerWidth > 0
    ? containerWidth
    : yearSpan * pixelsPerYear + padding * 2

  function getEventPosition(dateStr: string): number {
    const year = getYear(dateStr)
    const fraction = getDateFraction(dateStr)
    return padding + (year - minYear + fraction) * pixelsPerYear
  }

  useEffect(() => {
    if (!scrollRef.current) return
    if (isFixedRange) {
      // Fixed range fills viewport — reset scroll
      scrollRef.current.scrollLeft = 0
    } else if (sortedEvents.length > 0) {
      const firstPos = getEventPosition(sortedEvents[0].startDate)
      scrollRef.current.scrollLeft = Math.max(0, firstPos - 200)
    }
    // Only on mount / zoom change / range change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomLevel, sortedEvents.length, isFixedRange])

  const handleScrollKeyDown = useCallback((e: KeyboardEvent<HTMLDivElement>) => {
    const container = scrollRef.current
    if (!container) return
    const step = 200
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      container.scrollBy({ left: step, behavior: 'smooth' })
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      container.scrollBy({ left: -step, behavior: 'smooth' })
    }
  }, [])

  return (
    <section className="timeline" aria-label="Tidslinje">
      <div
        className="timeline__scroll"
        ref={scrollRef}
        tabIndex={0}
        role="region"
        aria-label="Tidslinjenavigering, använd piltangenter för att scrolla"
        onKeyDown={handleScrollKeyDown}
      >
        <div className="timeline__canvas" style={{ width: totalWidth }}>
          {/* Cards above the line (even indices) */}
          <div className="timeline__cards timeline__cards--above">
            {sortedEvents.map((event, i) => {
              if (i % 2 !== 0) return null
              if (!expandedIds.has(event.id)) return null
              return (
                <div
                  key={event.id}
                  className="timeline__card-anchor"
                  style={{ left: getEventPosition(event.startDate) }}
                >
                  <EventDetail event={event} position="above" />
                </div>
              )
            })}
          </div>

          {/* The horizontal line */}
          <div className="timeline__line-area">
            <div className="timeline__line" />
            {/* Year markers */}
            {yearMarkers.map(year => (
              <div
                key={year}
                className="timeline__year-marker"
                style={{ left: padding + (year - minYear) * pixelsPerYear }}
              >
                <div className="timeline__year-tick" />
                <span className="timeline__year-label">{year}</span>
              </div>
            ))}
            {/* Event dots */}
            {sortedEvents.map((event, i) => (
              <TimelineEvent
                key={event.id}
                event={event}
                index={i}
                isSelected={expandedIds.has(event.id)}
                onToggle={() => handleToggle(event.id)}
                style={{ left: getEventPosition(event.startDate) }}
              />
            ))}
          </div>

          {/* Cards below the line (odd indices) */}
          <div className="timeline__cards timeline__cards--below">
            {sortedEvents.map((event, i) => {
              if (i % 2 !== 1) return null
              if (!expandedIds.has(event.id)) return null
              return (
                <div
                  key={event.id}
                  className="timeline__card-anchor"
                  style={{ left: getEventPosition(event.startDate) }}
                >
                  <EventDetail event={event} position="below" />
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Timeline
