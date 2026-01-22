import { ForbiddenException, NotFoundException } from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'

import { ArticlesService } from '../../src/articles/articles.service'
import { CreateArticleBodyDto } from '../../src/articles/dto/create-article-body.dto'
import { GetArticleQueryDto } from '../../src/articles/dto/get-article-query.dto'
import { UpdateArticleBodyDto } from '../../src/articles/dto/update-article-body.dto'
import { Article } from '../../src/articles/entities/article.entity'
import { User } from '../../src/users/entities/user.entity'

describe('ArticlesService', () => {
  let service: ArticlesService

  const mockUser: User = {
    id: 1,
    email: 'test@example.com',
    username: 'testuser',
    password: 'hashedPassword',
    articles: [],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  }

  const mockArticle: Article = {
    id: 1,
    title: 'Test Article',
    description: 'Test Description',
    publishedAt: new Date('2024-01-01'),
    authorId: 1,
    author: mockUser,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  }

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ArticlesService,
        {
          provide: getRepositoryToken(Article),
          useValue: mockRepository,
        },
      ],
    }).compile()

    service = module.get<ArticlesService>(ArticlesService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('create', () => {
    it('должен создать статью', async () => {
      const userId = 1
      const createDto: CreateArticleBodyDto = {
        title: 'New Article',
        description: 'New Description',
      }

      const createdArticle = {
        ...createDto,
        authorId: userId,
        publishedAt: expect.any(Date),
      }

      const savedArticle = {
        ...createdArticle,
        id: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      const articleWithAuthor = {
        ...savedArticle,
        author: mockUser,
      }

      mockRepository.create.mockReturnValue(createdArticle)
      mockRepository.save.mockResolvedValue(savedArticle)
      mockRepository.findOne.mockResolvedValue(articleWithAuthor)

      const result = await service.create(userId, createDto)

      expect(mockRepository.create).toHaveBeenCalledWith({
        ...createDto,
        authorId: userId,
        publishedAt: expect.any(Date),
      })
      expect(mockRepository.save).toHaveBeenCalledWith(createdArticle)
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: savedArticle.id },
        relations: ['author'],
      })
      expect(result).toEqual({
        id: articleWithAuthor.id,
        title: articleWithAuthor.title,
        description: articleWithAuthor.description,
        publishedAt: articleWithAuthor.publishedAt,
        authorId: articleWithAuthor.authorId,
        author: {
          id: mockUser.id,
          username: mockUser.username,
          email: mockUser.email,
        },
        createdAt: articleWithAuthor.createdAt,
        updatedAt: articleWithAuthor.updatedAt,
      })
    })
  })

  describe('findAll', () => {
    it('должен вернуть список статей с пагинацией', async () => {
      const query: GetArticleQueryDto = {
        page: 1,
        limit: 10,
        order: 'desc',
        orderBy: 'createdAt',
      }

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockArticle], 1]),
      }

      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder)

      const result = await service.findAll(query)

      expect(mockRepository.createQueryBuilder).toHaveBeenCalledWith('article')
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'article.author',
        'author',
      )
      expect(mockQueryBuilder.where).toHaveBeenCalledWith({})
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'article.createdAt',
        'DESC',
      )
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0)
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10)
      expect(result.data).toHaveLength(1)
      expect(result.meta.pagination).toEqual({
        page: 1,
        pageSize: 10,
        pageCount: 1,
        total: 1,
      })
    })

    it('должен фильтровать по authorId', async () => {
      const query: GetArticleQueryDto = {
        page: 1,
        limit: 10,
        authorId: 1,
      }

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockArticle], 1]),
      }

      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder)

      await service.findAll(query)

      expect(mockQueryBuilder.where).toHaveBeenCalledWith({ authorId: 1 })
    })

    it('должен фильтровать по датам', async () => {
      const query: GetArticleQueryDto = {
        page: 1,
        limit: 10,
        startDate: '2024-01-01T00:00:00Z',
        endDate: '2024-12-31T23:59:59Z',
      }

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockArticle], 1]),
      }

      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder)

      await service.findAll(query)

      expect(mockQueryBuilder.where).toHaveBeenCalledWith({
        publishedAt: expect.any(Object),
      })
    })

    it('должен выполнять поиск по title', async () => {
      const query: GetArticleQueryDto = {
        page: 1,
        limit: 10,
        search: 'Test',
      }

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockArticle], 1]),
      }

      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder)

      await service.findAll(query)

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'article.title ILIKE :search',
        { search: '%Test%' },
      )
    })

    it('должен использовать значения по умолчанию для пагинации', async () => {
      const query = {} as GetArticleQueryDto

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      }

      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder)

      await service.findAll(query)

      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0)
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10)
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'article.createdAt',
        'DESC',
      )
    })
  })

  describe('findOne', () => {
    it('должен вернуть статью по id', async () => {
      mockRepository.findOne.mockResolvedValue(mockArticle)

      const result = await service.findOne(1)

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: ['author'],
      })
      expect(result).toEqual({
        id: mockArticle.id,
        title: mockArticle.title,
        description: mockArticle.description,
        publishedAt: mockArticle.publishedAt,
        authorId: mockArticle.authorId,
        author: {
          id: mockUser.id,
          username: mockUser.username,
          email: mockUser.email,
        },
        createdAt: mockArticle.createdAt,
        updatedAt: mockArticle.updatedAt,
      })
    })

    it('должен выбросить NotFoundException если статья не найдена', async () => {
      mockRepository.findOne.mockResolvedValue(null)

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException)
      await expect(service.findOne(999)).rejects.toThrow(
        'Article with ID 999 not found',
      )
    })
  })

  describe('update', () => {
    it('должен обновить статью', async () => {
      const updateDto: UpdateArticleBodyDto = {
        title: 'Updated Title',
      }

      const updatedArticle = {
        ...mockArticle,
        ...updateDto,
      }

      mockRepository.findOne.mockResolvedValue(mockArticle)
      mockRepository.save.mockResolvedValue(updatedArticle)

      const result = await service.update(1, 1, updateDto)

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: ['author'],
      })
      expect(mockRepository.save).toHaveBeenCalled()
      expect(result.title).toBe('Updated Title')
    })

    it('должен выбросить NotFoundException если статья не найдена', async () => {
      const updateDto: UpdateArticleBodyDto = {
        title: 'Updated Title',
      }

      mockRepository.findOne.mockResolvedValue(null)

      await expect(service.update(999, 1, updateDto)).rejects.toThrow(
        NotFoundException,
      )
    })

    it('должен выбросить ForbiddenException если пользователь не является автором', async () => {
      const updateDto: UpdateArticleBodyDto = {
        title: 'Updated Title',
      }

      mockRepository.findOne.mockResolvedValue(mockArticle)

      await expect(service.update(1, 999, updateDto)).rejects.toThrow(
        ForbiddenException,
      )
      await expect(service.update(1, 999, updateDto)).rejects.toThrow(
        'You can only update your own articles',
      )
    })
  })

  describe('remove', () => {
    it('должен удалить статью', async () => {
      mockRepository.findOne.mockResolvedValue(mockArticle)
      mockRepository.remove.mockResolvedValue(mockArticle)

      await service.remove(1, 1)

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
      })
      expect(mockRepository.remove).toHaveBeenCalledWith(mockArticle)
    })

    it('должен выбросить NotFoundException если статья не найдена', async () => {
      mockRepository.findOne.mockResolvedValue(null)

      await expect(service.remove(999, 1)).rejects.toThrow(NotFoundException)
    })

    it('должен выбросить ForbiddenException если пользователь не является автором', async () => {
      mockRepository.findOne.mockResolvedValue(mockArticle)

      await expect(service.remove(1, 999)).rejects.toThrow(ForbiddenException)
      await expect(service.remove(1, 999)).rejects.toThrow(
        'You can only delete your own articles',
      )
    })
  })
})
