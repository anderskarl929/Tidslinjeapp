export interface TimelineEventData {
  id: string;
  title: string;
  startDate: string;
  endDate?: string;
  category: string;
  description: string;
  media?: {
    type: string;
    url: string;
    alt?: string;
  };
  tags?: string[];
  importance?: number;
  datePrecision?: 'year' | 'month' | 'day';
}

export interface PaginatedResponse<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}
