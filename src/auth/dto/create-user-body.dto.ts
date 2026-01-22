import { tags } from 'typia'

export interface CreateUserBodyDto {
  email: string & tags.Format<'email'>
  password: string & tags.MinLength<6> & tags.MaxLength<100>
  username: string & tags.MinLength<3> & tags.MaxLength<50>
}
