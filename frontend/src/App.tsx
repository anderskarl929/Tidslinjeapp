import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { TimelineEventData, PaginatedResponse } from './types'
import Timeline from './components/Timeline'
import TimelineFilter from './components/TimelineFilter'
import TimelineSearch from './components/TimelineSearch'
import EpochTabs, { EPOCHS, FOCUS_TIMELINES } from './components/EpochTabs'
import AdminPanel from './components/AdminPanel'
import { useDebounce } from './hooks/useDebounce'
import './styles/app.css'

function getYear(dateStr: string): number {
  const match = dateStr.match(/^-?(\d{4})/)
  if (!match) return 0
  const year = parseInt(match[1], 10)
  return dateStr.startsWith('-') ? -year : year
}

function App() {
  const [events, setEvents] = useState<TimelineEventData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [zoomLevel, setZoomLevel] = useState(3)
  const [adminOpen, setAdminOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [activeEpoch, setActiveEpoch] = useState('alla')
  const [activeFocus, setActiveFocus] = useState<string | null>(null)
  const filterRef = useRef<HTMLDivElement>(null)
  const debouncedQuery = useDebounce(searchQuery, 250)

  useEffect(() => {
    const controller = new AbortController()
    const fetchEvents = async () => {
      try {
        const res = await fetch('/api/events?limit=50', { signal: controller.signal })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const paged: PaginatedResponse<TimelineEventData> = await res.json()
        setEvents(paged.data)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Kunde inte hämta händelser')
      } finally {
        setLoading(false)
      }
    }
    fetchEvents()
    return () => controller.abort()
  }, [refreshKey])

  const categories = useMemo(() => {
    const cats = new Set<string>()
    events.forEach(e => cats.add(e.category))
    return Array.from(cats).sort()
  }, [events])

  const filteredEvents = useMemo(() => {
    let result = events

    // Filter by focus timeline (individual event)
    if (activeFocus) {
      const focus = FOCUS_TIMELINES.find(f => f.id === activeFocus)
      if (focus) {
        result = result.filter(e => {
          const year = getYear(e.startDate)
          return year >= focus.startYear && year <= focus.endYear
        })
      }
    }
    // Filter by epoch
    else if (activeEpoch !== 'alla') {
      const epoch = EPOCHS.find(e => e.id === activeEpoch)
      if (epoch) {
        result = result.filter(e => {
          const year = getYear(e.startDate)
          return year >= epoch.startYear && year < epoch.endYear
        })
      }
    }

    if (selectedCategories.size > 0) {
      result = result.filter(e => selectedCategories.has(e.category))
    }

    if (debouncedQuery.trim()) {
      const q = debouncedQuery.toLowerCase()
      result = result.filter(e =>
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        (e.tags && e.tags.some(t => t.toLowerCase().includes(q)))
      )
    }

    return result
  }, [events, selectedCategories, debouncedQuery, activeEpoch, activeFocus])

  const handleCategoryToggle = useCallback((category: string) => {
    setSelectedCategories(prev => {
      const next = new Set(prev)
      if (next.has(category)) {
        next.delete(category)
      } else {
        next.add(category)
      }
      return next
    })
  }, [])

  const handleAdminChange = useCallback(() => {
    setRefreshKey(prev => prev + 1)
  }, [])

  const handleZoomIn = useCallback(() => {
    setZoomLevel(prev => Math.min(prev + 1, 6))
  }, [])

  const handleZoomOut = useCallback(() => {
    setZoomLevel(prev => Math.max(prev - 1, 1))
  }, [])

  const handleEpochChange = useCallback((epochId: string) => {
    setActiveEpoch(epochId)
  }, [])

  const handleFocusChange = useCallback((focusId: string | null) => {
    setActiveFocus(focusId)
  }, [])

  useEffect(() => {
    if (!filterOpen) return
    function handleClickOutside(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false)
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setFilterOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [filterOpen])

  if (loading) {
    return (
      <main className="app">
        <p className="app-status" role="status">
          <span style={{
            display: 'inline-block',
            width: '16px',
            height: '16px',
            border: '2px solid var(--color-border)',
            borderTopColor: 'var(--color-accent)',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            marginRight: '0.5rem',
            verticalAlign: 'middle',
          }} />
          Laddar arkivet...
        </p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </main>
    )
  }

  if (error) {
    return (
      <main className="app">
        <p className="app-status app-error" role="alert">Fel: {error}</p>
      </main>
    )
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__logo">
          <svg className="app-header__icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span className="app-header__title">Historisk Tidslinje</span>
        </div>
        <div className="app-header__search">
          <TimelineSearch query={searchQuery} onQueryChange={setSearchQuery} />
        </div>
        <div className="app-header__filter" ref={filterRef}>
          <button
            type="button"
            className={`app-header__filter-btn ${selectedCategories.size > 0 ? 'app-header__filter-btn--active' : ''}`}
            onClick={() => setFilterOpen(prev => !prev)}
            aria-expanded={filterOpen}
            aria-haspopup="true"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            Filter
            {selectedCategories.size > 0 && (
              <span className="app-header__filter-count">{selectedCategories.size}</span>
            )}
          </button>
          {filterOpen && (
            <div className="app-header__filter-dropdown">
              <TimelineFilter
                categories={categories}
                selectedCategories={selectedCategories}
                onToggle={handleCategoryToggle}
              />
            </div>
          )}
        </div>
        <div className="app-header__admin">
          <button
            type="button"
            className={`app-header__admin-btn${adminOpen ? ' app-header__admin-btn--active' : ''}`}
            onClick={() => setAdminOpen(prev => !prev)}
            aria-label={adminOpen ? 'Stäng adminpanel' : 'Öppna adminpanel'}
            aria-expanded={adminOpen}
            aria-controls="admin-panel"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M6 20v-2a6 6 0 0 1 12 0v2" />
            </svg>
            Admin
          </button>
        </div>
      </header>

      <EpochTabs
        activeEpoch={activeEpoch}
        activeFocus={activeFocus}
        onEpochChange={handleEpochChange}
        onFocusChange={handleFocusChange}
      />

      <main className="app-main">
        {filteredEvents.length === 0 ? (
          <p className="app-status" role="status">
            {activeFocus
              ? `Inga händelser hittades för "${FOCUS_TIMELINES.find(f => f.id === activeFocus)?.label}".`
              : activeEpoch !== 'alla'
                ? `Inga händelser hittades i epoken "${EPOCHS.find(e => e.id === activeEpoch)?.label}".`
                : 'Inga händelser matchar din sökning.'}
          </p>
        ) : (
          <Timeline
            events={filteredEvents}
            zoomLevel={zoomLevel}
            {...(activeFocus ? {
              fixedMinYear: FOCUS_TIMELINES.find(f => f.id === activeFocus)?.startYear,
              fixedMaxYear: FOCUS_TIMELINES.find(f => f.id === activeFocus)?.endYear,
            } : {})}
          />
        )}
      </main>

      <div className="app-zoom">
        <button
          type="button"
          className="app-zoom__btn"
          onClick={handleZoomIn}
          aria-label="Zooma in"
          disabled={zoomLevel >= 6}
        >
          +
        </button>
        <button
          type="button"
          className="app-zoom__btn"
          onClick={handleZoomOut}
          aria-label="Zooma ut"
          disabled={zoomLevel <= 1}
        >
          &minus;
        </button>
      </div>

      <AdminPanel
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        onDataChanged={handleAdminChange}
      />
    </div>
  )
}

export default App
