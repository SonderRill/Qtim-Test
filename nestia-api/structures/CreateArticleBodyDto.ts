import type { MaxLength } from 'typia/lib/tags/MaxLength'
import type { MinLength } from 'typia/lib/tags/MinLength'

export type CreateArticleBodyDto = {
  title: string & MinLength<5> & MaxLength<80>
  description: string & MinLength<10>
}
