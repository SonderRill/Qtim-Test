import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Between, FindOptionsWhere, Repository } from 'typeorm'

import { GetManyResponseDto } from '../common/dto/get-many-response.dto'
import { ArticleOutputDto } from './dto/article-output.dto'
import { CreateArticleBodyDto } from './dto/create-article-body.dto'
import { GetArticleQueryDto } from './dto/get-article-query.dto'
import { UpdateArticleBodyDto } from './dto/update-article-body.dto'
import { Article } from './entities/article.entity'

@Injectable()
export class ArticlesService {
  constructor(
    @InjectRepository(Article)
    private readonly articleRepository: Repository<Article>,
  ) {}

  async create(
    userId: number,
    createArticleDto: CreateArticleBodyDto,
  ): Promise<ArticleOutputDto> {
    const article = this.articleRepository.create({
      ...createArticleDto,
      authorId: userId,
      publishedAt: new Date(),
    })

    const savedArticle = await this.articleRepository.save(article)
    const articleWithAuthor = await this.articleRepository.findOne({
      where: { id: savedArticle.id },
      relations: ['author'],
    })

    return this.mapToOutputDto(articleWithAuthor!)
  }

  async findAll(
    query: GetArticleQueryDto,
  ): Promise<GetManyResponseDto<ArticleOutputDto>> {
    const {
      page = 1,
      limit = 10,
      order = 'desc',
      orderBy = 'createdAt',
      search,
      authorId,
      startDate,
      endDate,
    } = query

    const skip = (page - 1) * limit

    const where: FindOptionsWhere<Article> = {}

    if (authorId) {
      where.authorId = authorId
    }

    if (startDate && endDate) {
      where.publishedAt = Between(new Date(startDate), new Date(endDate))
    } else if (startDate) {
      where.publishedAt = Between(new Date(startDate), new Date())
    } else if (endDate) {
      where.publishedAt = Between(new Date(0), new Date(endDate))
    }

    const queryBuilder = this.articleRepository
      .createQueryBuilder('article')
      .leftJoinAndSelect('article.author', 'author')
      .where(where)

    if (search) {
      // Используем ILIKE для живого поиска по вхождениям без учёта регистра
      queryBuilder.andWhere('article.title ILIKE :search', {
        search: `%${search}%`,
      })
    }

    queryBuilder
      .orderBy(`article.${orderBy}`, order.toUpperCase() as 'ASC' | 'DESC')
      .skip(skip)
      .take(limit)

    const [articles, total] = await queryBuilder.getManyAndCount()

    return {
      data: articles.map((article) => this.mapToOutputDto(article)),
      meta: {
        pagination: {
          page,
          pageSize: limit,
          pageCount: Math.ceil(total / limit),
          total,
        },
      },
    }
  }

  async findOne(id: number): Promise<ArticleOutputDto> {
    const article = await this.articleRepository.findOne({
      where: { id },
      relations: ['author'],
    })

    if (!article) {
      throw new NotFoundException(`Article with ID ${id} not found`)
    }

    return this.mapToOutputDto(article)
  }

  async update(
    id: number,
    userId: number,
    updateArticleDto: UpdateArticleBodyDto,
  ): Promise<ArticleOutputDto> {
    const article = await this.articleRepository.findOne({
      where: { id },
      relations: ['author'],
    })

    if (!article) {
      throw new NotFoundException(`Article with ID ${id} not found`)
    }

    if (article.authorId !== userId) {
      throw new ForbiddenException('You can only update your own articles')
    }

    Object.assign(article, updateArticleDto)
    const updatedArticle = await this.articleRepository.save(article)

    return this.mapToOutputDto(updatedArticle)
  }

  async remove(id: number, userId: number): Promise<void> {
    const article = await this.articleRepository.findOne({
      where: { id },
    })

    if (!article) {
      throw new NotFoundException(`Article with ID ${id} not found`)
    }

    if (article.authorId !== userId) {
      throw new ForbiddenException('You can only delete your own articles')
    }

    await this.articleRepository.remove(article)
  }

  private mapToOutputDto(article: Article): ArticleOutputDto {
    return {
      id: article.id,
      title: article.title,
      description: article.description,
      publishedAt: article.publishedAt,
      authorId: article.authorId,
      author: {
        id: article.author.id,
        username: article.author.username,
        email: article.author.email,
      },
      createdAt: article.createdAt,
      updatedAt: article.updatedAt,
    }
  }
}
