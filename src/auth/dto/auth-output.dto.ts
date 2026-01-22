export interface AuthOutputDto {
  access_token: string
  user: {
    id: number
    email: string
    username: string
  }
}
