import type { Format } from 'typia/lib/tags/Format'

export type LoginBodyDto = {
  email: string & Format<'email'>
  password: string
}
