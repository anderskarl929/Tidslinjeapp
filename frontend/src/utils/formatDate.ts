import { parseISO, format } from 'date-fns'
import { sv } from 'date-fns/locale'

export function formatDate(dateStr: string, precision?: 'year' | 'month' | 'day'): string {
  try {
    const date = parseISO(dateStr)
    if (isNaN(date.getTime())) return dateStr

    if (precision === 'year' || /^\d{4}$/.test(dateStr)) {
      return format(date, 'yyyy', { locale: sv })
    }
    if (precision === 'month' || /^\d{4}-\d{2}$/.test(dateStr)) {
      return format(date, 'MMMM yyyy', { locale: sv })
    }
    return format(date, 'd MMMM yyyy', { locale: sv })
  } catch {
    return dateStr
  }
}
