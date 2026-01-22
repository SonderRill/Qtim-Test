import { tags } from 'typia'

import { GetManyParamsDto } from '../../common/dto/get-many-params.dto'

export interface GetArticleQueryDto extends GetManyParamsDto<
  'title' | 'publishedAt' | 'createdAt'
> {
  search?: string & tags.MaxLength<100>
  authorId?: number
  startDate?: string & tags.Format<'date-time'>
  endDate?: string & tags.Format<'date-time'>
}
