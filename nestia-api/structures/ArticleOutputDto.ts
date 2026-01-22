import type { Format } from 'typia/lib/tags/Format'

export type ArticleOutputDto = {
  id: number
  title: string
  description: string
  publishedAt: string & Format<'date-time'>
  authorId: number
  author: {
    id: number
    username: string
    email: string
  }
  createdAt: string & Format<'date-time'>
  updatedAt: string & Format<'date-time'>
}
