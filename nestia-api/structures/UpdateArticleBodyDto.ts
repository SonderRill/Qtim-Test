import type { MaxLength } from 'typia/lib/tags/MaxLength'
import type { MinLength } from 'typia/lib/tags/MinLength'

export type UpdateArticleBodyDto = {
  title?: undefined | (string & MinLength<5> & MaxLength<80>)
  description?: undefined | (string & MinLength<10>)
}
