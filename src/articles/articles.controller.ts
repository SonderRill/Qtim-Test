import { TypedBody, TypedParam, TypedQuery } from '@nestia/core'
import { CacheTTL } from '@nestjs/cache-manager'
import {
  Controller,
  Delete,
  Get,
  Post,
  Put,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common'

import { CurrentUser } from '../auth/decorators/current-user.decorator'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { HttpCacheInterceptor } from '../cache/interceptors'
import { GetManyResponseDto } from '../common/dto/get-many-response.dto'
import { ArticlesService } from './articles.service'
import { ArticleOutputDto } from './dto/article-output.dto'
import { CreateArticleBodyDto } from './dto/create-article-body.dto'
import { GetArticleQueryDto } from './dto/get-article-query.dto'
import { UpdateArticleBodyDto } from './dto/update-article-body.dto'

@Controller('articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  /**
   * @tag Article
   * @summary Create new article
   * @security bearer
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @TypedBody() createArticleDto: CreateArticleBodyDto,
    @CurrentUser() user: { id: number },
  ): Promise<ArticleOutputDto> {
    return this.articlesService.create(user.id, createArticleDto)
  }

  /**
   * @tag Article
   * @summary Get all articles with pagination and filters
   */
  @Get()
  @UseInterceptors(HttpCacheInterceptor)
  @CacheTTL(300)
  async findAll(
    @TypedQuery() query: GetArticleQueryDto,
  ): Promise<GetManyResponseDto<ArticleOutputDto>> {
    return this.articlesService.findAll(query)
  }

  /**
   * @tag Article
   * @summary Get article by id
   */
  @Get(':id')
  @UseInterceptors(HttpCacheInterceptor)
  @CacheTTL(300)
  async findOne(@TypedParam('id') id: number): Promise<ArticleOutputDto> {
    return this.articlesService.findOne(id)
  }

  /**
   * @tag Article
   * @summary Update article
   * @security bearer
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @TypedParam('id') id: number,
    @TypedBody() updateArticleDto: UpdateArticleBodyDto,
    @CurrentUser() user: { id: number },
  ): Promise<ArticleOutputDto> {
    return this.articlesService.update(id, user.id, updateArticleDto)
  }

  /**
   * @tag Article
   * @summary Delete article
   * @security bearer
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(
    @TypedParam('id') id: number,
    @CurrentUser() user: { id: number },
  ): Promise<void> {
    return this.articlesService.remove(id, user.id)
  }
}
