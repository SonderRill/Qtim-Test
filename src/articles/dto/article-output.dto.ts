export interface ArticleOutputDto {
  id: number
  title: string
  description: string
  publishedAt: Date
  authorId: number
  author: {
    id: number
    username: string
    email: string
  }
  createdAt: Date
  updatedAt: Date
}
