import type { Format } from 'typia/lib/tags/Format'
import type { MaxLength } from 'typia/lib/tags/MaxLength'

export type GetArticleQueryDto = {
  search?: undefined | (string & MaxLength<100>)
  authorId?: undefined | number
  startDate?: undefined | (string & Format<'date-time'>)
  endDate?: undefined | (string & Format<'date-time'>)
  page: number
  limit: number
  order?: undefined | 'asc' | 'desc'
  orderBy?: undefined | 'title' | 'publishedAt' | 'createdAt'
}
