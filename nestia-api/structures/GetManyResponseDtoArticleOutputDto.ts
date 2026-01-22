import type { ArticleOutputDto } from './ArticleOutputDto'

export type GetManyResponseDtoArticleOutputDto = {
  data: ArticleOutputDto[]
  meta: {
    pagination: {
      page: number
      pageSize: number
      pageCount: number
      total: number
    }
  }
}
