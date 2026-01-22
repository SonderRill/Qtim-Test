import type { Format } from 'typia/lib/tags/Format'
import type { MaxLength } from 'typia/lib/tags/MaxLength'
import type { MinLength } from 'typia/lib/tags/MinLength'

export type CreateUserBodyDto = {
  email: string & Format<'email'>
  password: string & MinLength<6> & MaxLength<100>
  username: string & MinLength<3> & MaxLength<50>
}
