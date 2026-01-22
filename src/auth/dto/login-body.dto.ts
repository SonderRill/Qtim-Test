import { tags } from 'typia'

export interface LoginBodyDto {
  email: string & tags.Format<'email'>
  password: string
}
