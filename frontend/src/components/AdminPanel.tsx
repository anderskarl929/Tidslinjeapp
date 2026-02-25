import { useState, useEffect, useCallback, useRef } from 'react'
import { TimelineEventData, PaginatedResponse } from '../types'
import EventForm from './EventForm'
import '../styles/admin-panel.css'

interface AdminPanelProps {
  isOpen: boolean
  onClose: () => void
  onDataChanged: () => void
}

type PanelView = 'list' | 'create' | 'edit'

function AdminPanel({ isOpen, onClose, onDataChanged }: AdminPanelProps) {
  const [events, setEvents] = useState<TimelineEventData[]>([])
  const [loading, setLoading] = useState(false)
  const [view, setView] = useState<PanelView>('list')
  const [editTarget, setEditTarget] = useState<TimelineEventData | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  // Fetch event list whenever panel opens
  useEffect(() => {
    if (!isOpen) return
    setLoading(true)
    setError(null)
    fetch('/api/events?limit=200')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<PaginatedResponse<TimelineEventData>>
      })
      .then(paged => setEvents(paged.data))
      .catch(err => setError(err instanceof Error ? err.message : 'Kunde inte ladda händelser'))
      .finally(() => setLoading(false))
  }, [isOpen])

  // Focus close button and reset view when panel opens
  useEffect(() => {
    if (isOpen) {
      closeButtonRef.current?.focus()
      setView('list')
      setEditTarget(null)
      setDeleteConfirmId(null)
    }
  }, [isOpen])

  // Escape key: back to list or close panel
  useEffect(() => {
    if (!isOpen) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (view !== 'list') {
          setView('list')
          setEditTarget(null)
        } else {
          onClose()
        }
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, view, onClose])

  const handleCreate = useCallback(() => {
    setEditTarget(null)
    setView('create')
  }, [])

  const handleEdit = useCallback((event: TimelineEventData) => {
    setEditTarget(event)
    setView('edit')
  }, [])

  const handleDeleteClick = useCallback((id: string) => {
    setDeleteConfirmId(id)
  }, [])

  const handleDeleteConfirm = useCallback(async (id: string) => {
    setDeleting(true)
    setError(null)
    try {
      const res = await fetch(`/api/events/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setEvents(prev => prev.filter(e => e.id !== id))
      setDeleteConfirmId(null)
      onDataChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte ta bort händelse')
    } finally {
      setDeleting(false)
    }
  }, [onDataChanged])

  const handleFormSave = useCallback((saved: TimelineEventData) => {
    setEvents(prev => {
      const idx = prev.findIndex(e => e.id === saved.id)
      if (idx === -1) return [...prev, saved]
      const next = [...prev]
      next[idx] = saved
      return next
    })
    setView('list')
    setEditTarget(null)
    onDataChanged()
  }, [onDataChanged])

  const handleBack = useCallback(() => {
    setView('list')
    setEditTarget(null)
  }, [])

  const sortedEvents = [...events].sort((a, b) => a.startDate.localeCompare(b.startDate))

  const panelTitle = view === 'list' ? 'Adminpanel'
    : view === 'create' ? 'Ny händelse'
    : 'Redigera händelse'

  return (
    <>
      <div
        className={`admin-backdrop${isOpen ? ' admin-backdrop--visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        id="admin-panel"
        className={`admin-panel${isOpen ? ' admin-panel--open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Adminpanel"
        aria-hidden={!isOpen}
      >
        <div className="admin-panel__header">
          <h2 className="admin-panel__title">{panelTitle}</h2>
          <button
            type="button"
            ref={closeButtonRef}
            className="admin-panel__close"
            onClick={view !== 'list' ? handleBack : onClose}
            aria-label={view !== 'list' ? 'Tillbaka till listan' : 'Stäng adminpanel'}
          >
            {view !== 'list' ? (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            )}
          </button>
        </div>

        {error && (
          <div className="admin-panel__error" role="alert">{error}</div>
        )}

        <div className="admin-panel__body">
          {view === 'list' ? (
            <>
              <button
                type="button"
                className="admin-panel__add-btn"
                onClick={handleCreate}
              >
                + Lägg till händelse
              </button>

              {loading ? (
                <p className="admin-panel__status">Laddar...</p>
              ) : sortedEvents.length === 0 ? (
                <p className="admin-panel__status">Inga händelser ännu.</p>
              ) : (
                <ul className="admin-event-list" aria-label="Händelser">
                  {sortedEvents.map(event => (
                    <li key={event.id} className="admin-event-list__item">
                      <div className="admin-event-list__info">
                        <span className="admin-event-list__title">{event.title}</span>
                        <span className="admin-event-list__meta">
                          {event.startDate} · {event.category}
                        </span>
                      </div>
                      <div className="admin-event-list__actions">
                        {deleteConfirmId === event.id ? (
                          <>
                            <button
                              type="button"
                              className="admin-event-list__btn admin-event-list__btn--confirm"
                              onClick={() => handleDeleteConfirm(event.id)}
                              disabled={deleting}
                              aria-label={`Bekräfta borttagning av ${event.title}`}
                            >
                              {deleting ? '...' : 'Ja'}
                            </button>
                            <button
                              type="button"
                              className="admin-event-list__btn admin-event-list__btn--cancel-delete"
                              onClick={() => setDeleteConfirmId(null)}
                              aria-label="Avbryt borttagning"
                            >
                              Nej
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="admin-event-list__btn admin-event-list__btn--edit"
                              onClick={() => handleEdit(event)}
                              aria-label={`Redigera ${event.title}`}
                            >
                              Redigera
                            </button>
                            <button
                              type="button"
                              className="admin-event-list__btn admin-event-list__btn--delete"
                              onClick={() => handleDeleteClick(event.id)}
                              aria-label={`Ta bort ${event.title}`}
                            >
                              Ta bort
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <EventForm
              initialData={editTarget}
              onSave={handleFormSave}
              onCancel={handleBack}
            />
          )}
        </div>
      </div>
    </>
  )
}

export default AdminPanel
