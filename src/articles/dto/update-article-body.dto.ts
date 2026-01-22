import { tags } from 'typia'

export interface UpdateArticleBodyDto {
  title?: string & tags.MinLength<5> & tags.MaxLength<80>
  description?: string & tags.MinLength<10>
}
