import { useState, useCallback, FormEvent } from 'react'
import { TimelineEventData } from '../types'
import '../styles/event-form.css'

interface EventFormProps {
  initialData: TimelineEventData | null
  onSave: (event: TimelineEventData) => void
  onCancel: () => void
}

interface FormState {
  title: string
  startDate: string
  endDate: string
  category: string
  description: string
  importance: string
  datePrecision: 'year' | 'month' | 'day'
  tags: string
  mediaType: string
  mediaUrl: string
  mediaAlt: string
}

interface FormErrors {
  title?: string
  startDate?: string
  category?: string
  description?: string
  importance?: string
  mediaUrl?: string
}

function toFormState(data: TimelineEventData | null): FormState {
  if (!data) {
    return {
      title: '', startDate: '', endDate: '', category: '',
      description: '', importance: '3', datePrecision: 'day',
      tags: '', mediaType: 'image', mediaUrl: '', mediaAlt: '',
    }
  }
  return {
    title: data.title,
    startDate: data.startDate,
    endDate: data.endDate ?? '',
    category: data.category,
    description: data.description,
    importance: data.importance != null ? String(data.importance) : '3',
    datePrecision: data.datePrecision ?? 'day',
    tags: data.tags ? data.tags.join(', ') : '',
    mediaType: data.media?.type ?? 'image',
    mediaUrl: data.media?.url ?? '',
    mediaAlt: data.media?.alt ?? '',
  }
}

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {}
  if (!form.title.trim()) errors.title = 'Titel krävs'
  if (!form.startDate.trim()) {
    errors.startDate = 'Startdatum krävs'
  } else if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(form.startDate.trim())) {
    errors.startDate = 'Format: ÅÅÅÅ, ÅÅÅÅ-MM eller ÅÅÅÅ-MM-DD'
  }
  if (!form.category.trim()) errors.category = 'Kategori krävs'
  if (!form.description.trim()) errors.description = 'Beskrivning krävs'
  if (form.importance !== '') {
    const n = Number(form.importance)
    if (isNaN(n) || n < 1 || n > 10) errors.importance = 'Måste vara 1–10'
  }
  if (form.mediaUrl.trim()) {
    try {
      new URL(form.mediaUrl.trim())
    } catch {
      if (!form.mediaUrl.trim().startsWith('/')) {
        errors.mediaUrl = 'Ogiltig URL'
      }
    }
  }
  return errors
}

function EventForm({ initialData, onSave, onCancel }: EventFormProps) {
  const [form, setForm] = useState<FormState>(() => toFormState(initialData))
  const [errors, setErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const isEdit = initialData !== null

  const handleChange = useCallback((
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    setErrors(prev => ({ ...prev, [name]: undefined }))
  }, [])

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault()
    const validationErrors = validate(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setSaving(true)
    setServerError(null)

    const payload: Record<string, unknown> = {
      title: form.title.trim(),
      startDate: form.startDate.trim(),
      category: form.category.trim(),
      description: form.description.trim(),
      datePrecision: form.datePrecision,
    }
    if (form.endDate.trim()) payload.endDate = form.endDate.trim()
    if (form.importance !== '') payload.importance = Number(form.importance)
    const tagList = form.tags.split(',').map(t => t.trim()).filter(Boolean)
    if (tagList.length > 0) payload.tags = tagList
    if (form.mediaUrl.trim()) {
      payload.media = {
        type: form.mediaType,
        url: form.mediaUrl.trim(),
        ...(form.mediaAlt.trim() ? { alt: form.mediaAlt.trim() } : {}),
      }
    }

    try {
      const url = isEdit ? `/api/events/${initialData.id}` : '/api/events'
      const method = isEdit ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `HTTP ${res.status}`)
      }
      const saved: TimelineEventData = await res.json()
      onSave(saved)
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Kunde inte spara')
    } finally {
      setSaving(false)
    }
  }, [form, isEdit, initialData, onSave])

  return (
    <form className="event-form" onSubmit={handleSubmit} noValidate>
      {serverError && (
        <div className="event-form__server-error" role="alert">{serverError}</div>
      )}

      <div className="event-form__field">
        <label className="event-form__label" htmlFor="ef-title">
          Titel <span aria-hidden="true">*</span>
        </label>
        <input
          id="ef-title"
          name="title"
          type="text"
          className={`event-form__input${errors.title ? ' event-form__input--error' : ''}`}
          value={form.title}
          onChange={handleChange}
          aria-describedby={errors.title ? 'ef-title-err' : undefined}
          aria-invalid={!!errors.title}
          autoComplete="off"
        />
        {errors.title && <span id="ef-title-err" className="event-form__error">{errors.title}</span>}
      </div>

      <div className="event-form__row">
        <div className="event-form__field">
          <label className="event-form__label" htmlFor="ef-startDate">
            Startdatum <span aria-hidden="true">*</span>
          </label>
          <input
            id="ef-startDate"
            name="startDate"
            type="text"
            className={`event-form__input${errors.startDate ? ' event-form__input--error' : ''}`}
            value={form.startDate}
            onChange={handleChange}
            placeholder="ÅÅÅÅ-MM-DD"
            aria-describedby={errors.startDate ? 'ef-start-err' : undefined}
            aria-invalid={!!errors.startDate}
          />
          {errors.startDate && <span id="ef-start-err" className="event-form__error">{errors.startDate}</span>}
        </div>

        <div className="event-form__field">
          <label className="event-form__label" htmlFor="ef-endDate">Slutdatum</label>
          <input
            id="ef-endDate"
            name="endDate"
            type="text"
            className="event-form__input"
            value={form.endDate}
            onChange={handleChange}
            placeholder="ÅÅÅÅ-MM-DD"
          />
        </div>
      </div>

      <div className="event-form__row">
        <div className="event-form__field">
          <label className="event-form__label" htmlFor="ef-datePrecision">Datumnoggrannhet</label>
          <select
            id="ef-datePrecision"
            name="datePrecision"
            className="event-form__select"
            value={form.datePrecision}
            onChange={handleChange}
          >
            <option value="day">Dag</option>
            <option value="month">Månad</option>
            <option value="year">År</option>
          </select>
        </div>

        <div className="event-form__field">
          <label className="event-form__label" htmlFor="ef-importance">Vikt (1–10)</label>
          <input
            id="ef-importance"
            name="importance"
            type="number"
            min="1"
            max="10"
            className={`event-form__input${errors.importance ? ' event-form__input--error' : ''}`}
            value={form.importance}
            onChange={handleChange}
            aria-describedby={errors.importance ? 'ef-imp-err' : undefined}
            aria-invalid={!!errors.importance}
          />
          {errors.importance && <span id="ef-imp-err" className="event-form__error">{errors.importance}</span>}
        </div>
      </div>

      <div className="event-form__field">
        <label className="event-form__label" htmlFor="ef-category">
          Kategori <span aria-hidden="true">*</span>
        </label>
        <input
          id="ef-category"
          name="category"
          type="text"
          className={`event-form__input${errors.category ? ' event-form__input--error' : ''}`}
          value={form.category}
          onChange={handleChange}
          placeholder="t.ex. Politik, Vetenskap..."
          aria-describedby={errors.category ? 'ef-cat-err' : undefined}
          aria-invalid={!!errors.category}
          list="ef-category-suggestions"
          autoComplete="off"
        />
        <datalist id="ef-category-suggestions">
          <option value="Politik" />
          <option value="Krig" />
          <option value="Kultur" />
          <option value="Vetenskap" />
          <option value="Teknik" />
          <option value="Hälsa" />
          <option value="Sport" />
        </datalist>
        {errors.category && <span id="ef-cat-err" className="event-form__error">{errors.category}</span>}
      </div>

      <div className="event-form__field">
        <label className="event-form__label" htmlFor="ef-description">
          Beskrivning <span aria-hidden="true">*</span>
        </label>
        <textarea
          id="ef-description"
          name="description"
          className={`event-form__textarea${errors.description ? ' event-form__input--error' : ''}`}
          value={form.description}
          onChange={handleChange}
          rows={4}
          aria-describedby={errors.description ? 'ef-desc-err' : undefined}
          aria-invalid={!!errors.description}
        />
        {errors.description && <span id="ef-desc-err" className="event-form__error">{errors.description}</span>}
      </div>

      <div className="event-form__field">
        <label className="event-form__label" htmlFor="ef-tags">Taggar</label>
        <input
          id="ef-tags"
          name="tags"
          type="text"
          className="event-form__input"
          value={form.tags}
          onChange={handleChange}
          placeholder="Kommaseparerade, t.ex. krig, europa"
        />
      </div>

      <fieldset className="event-form__fieldset">
        <legend className="event-form__legend">Media (valfritt)</legend>

        <div className="event-form__row">
          <div className="event-form__field">
            <label className="event-form__label" htmlFor="ef-mediaType">Typ</label>
            <select
              id="ef-mediaType"
              name="mediaType"
              className="event-form__select"
              value={form.mediaType}
              onChange={handleChange}
            >
              <option value="image">Bild</option>
              <option value="video">Video</option>
            </select>
          </div>
          <div className="event-form__field">
            <label className="event-form__label" htmlFor="ef-mediaAlt">Alt-text</label>
            <input
              id="ef-mediaAlt"
              name="mediaAlt"
              type="text"
              className="event-form__input"
              value={form.mediaAlt}
              onChange={handleChange}
              placeholder="Beskrivning av bilden"
            />
          </div>
        </div>

        <div className="event-form__field">
          <label className="event-form__label" htmlFor="ef-mediaUrl">URL</label>
          <input
            id="ef-mediaUrl"
            name="mediaUrl"
            type="text"
            className={`event-form__input${errors.mediaUrl ? ' event-form__input--error' : ''}`}
            value={form.mediaUrl}
            onChange={handleChange}
            placeholder="https://..."
            aria-describedby={errors.mediaUrl ? 'ef-media-err' : undefined}
            aria-invalid={!!errors.mediaUrl}
          />
          {errors.mediaUrl && <span id="ef-media-err" className="event-form__error">{errors.mediaUrl}</span>}
        </div>
      </fieldset>

      <div className="event-form__actions">
        <button
          type="button"
          className="event-form__btn event-form__btn--cancel"
          onClick={onCancel}
          disabled={saving}
        >
          Avbryt
        </button>
        <button
          type="submit"
          className="event-form__btn event-form__btn--save"
          disabled={saving}
        >
          {saving ? 'Sparar...' : isEdit ? 'Spara ändringar' : 'Skapa händelse'}
        </button>
      </div>
    </form>
  )
}

export default EventForm
