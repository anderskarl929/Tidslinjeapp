import { useState, useRef, useEffect } from 'react'
import '../styles/epoch-tabs.css'

export interface Epoch {
  id: string
  label: string
  startYear: number
  endYear: number
}

export interface FocusTimeline {
  id: string
  label: string
  startYear: number
  endYear: number
}

export const EPOCHS: Epoch[] = [
  { id: 'alla', label: 'Alla', startYear: -Infinity, endYear: Infinity },
  { id: 'antiken', label: 'Antiken', startYear: -800, endYear: 500 },
  { id: 'medeltiden', label: 'Medeltiden', startYear: 500, endYear: 1500 },
  { id: 'upplysningen', label: 'Upplysningen', startYear: 1500, endYear: 1800 },
  { id: '1800-talet', label: '1800-talet', startYear: 1800, endYear: 1900 },
  { id: '1900-1945', label: '1900–1945', startYear: 1900, endYear: 1945 },
  { id: 'kalla-kriget', label: 'Kalla kriget', startYear: 1945, endYear: 1991 },
]

export const FOCUS_TIMELINES: FocusTimeline[] = [
  { id: 'ww1', label: 'Första världskriget', startYear: 1914, endYear: 1919 },
  { id: 'ww2', label: 'Andra världskriget', startYear: 1939, endYear: 1945 },
  { id: 'space-race', label: 'Rymdkapplöpningen', startYear: 1957, endYear: 1969 },
  { id: 'digital', label: 'Digitala revolutionen', startYear: 1986, endYear: 2020 },
]

interface EpochTabsProps {
  activeEpoch: string
  activeFocus: string | null
  onEpochChange: (epochId: string) => void
  onFocusChange: (focusId: string | null) => void
}

function EpochTabs({ activeEpoch, activeFocus, onEpochChange, onFocusChange }: EpochTabsProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!dropdownOpen) return
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setDropdownOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [dropdownOpen])

  const handleEpochClick = (epochId: string) => {
    onFocusChange(null)
    onEpochChange(epochId)
  }

  const handleFocusSelect = (focusId: string) => {
    onFocusChange(focusId)
    onEpochChange('alla')
    setDropdownOpen(false)
  }

  const activeFocusLabel = activeFocus
    ? FOCUS_TIMELINES.find(f => f.id === activeFocus)?.label
    : null

  return (
    <nav className="epoch-tabs" aria-label="Välj historisk epok">
      <div className="epoch-tabs__bar">
        <div className="epoch-tabs__list" role="tablist">
          {EPOCHS.map(epoch => (
            <button
              key={epoch.id}
              type="button"
              role="tab"
              className={`epoch-tabs__tab${activeEpoch === epoch.id && !activeFocus ? ' epoch-tabs__tab--active' : ''}`}
              aria-selected={activeEpoch === epoch.id && !activeFocus}
              onClick={() => handleEpochClick(epoch.id)}
            >
              <span className="epoch-tabs__label">{epoch.label}</span>
              {epoch.id !== 'alla' && (
                <span className="epoch-tabs__range">
                  {epoch.startYear < 0 ? `${Math.abs(epoch.startYear)} f.Kr.` : epoch.startYear}–{epoch.endYear}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Dropdown tab — outside scrollable list to avoid overflow clipping */}
        <div className="epoch-tabs__dropdown" ref={dropdownRef}>
          <button
            type="button"
            role="tab"
            className={`epoch-tabs__tab epoch-tabs__tab--dropdown${activeFocus ? ' epoch-tabs__tab--active' : ''}${dropdownOpen ? ' epoch-tabs__tab--open' : ''}`}
            aria-selected={!!activeFocus}
            aria-expanded={dropdownOpen}
            aria-haspopup="listbox"
            onClick={() => setDropdownOpen(prev => !prev)}
          >
            <span className="epoch-tabs__label">
              {activeFocusLabel || 'Händelser'}
            </span>
            <svg className="epoch-tabs__chevron" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 5 6 8 9 5" />
            </svg>
          </button>

          {dropdownOpen && (
            <div className="epoch-tabs__menu" role="listbox" aria-label="Välj händelse">
              {FOCUS_TIMELINES.map(focus => (
                <button
                  key={focus.id}
                  type="button"
                  role="option"
                  className={`epoch-tabs__menu-item${activeFocus === focus.id ? ' epoch-tabs__menu-item--active' : ''}`}
                  aria-selected={activeFocus === focus.id}
                  onClick={() => handleFocusSelect(focus.id)}
                >
                  <span className="epoch-tabs__menu-label">{focus.label}</span>
                  <span className="epoch-tabs__menu-range">{focus.startYear}–{focus.endYear}</span>
                </button>
              ))}
              {activeFocus && (
                <button
                  type="button"
                  className="epoch-tabs__menu-item epoch-tabs__menu-item--clear"
                  onClick={() => {
                    onFocusChange(null)
                    setDropdownOpen(false)
                  }}
                >
                  <span className="epoch-tabs__menu-label">Visa alla</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}

export default EpochTabs
