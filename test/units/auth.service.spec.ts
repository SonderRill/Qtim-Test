import { CACHE_MANAGER } from '@nestjs/cache-manager'
import { UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Test, TestingModule } from '@nestjs/testing'
import * as bcrypt from 'bcrypt'

import { AuthService } from '../../src/auth/auth.service'
import { CreateUserBodyDto } from '../../src/auth/dto/create-user-body.dto'
import { LoginBodyDto } from '../../src/auth/dto/login-body.dto'
import { User } from '../../src/users/entities/user.entity'
import { UsersService } from '../../src/users/users.service'

jest.mock('bcrypt')

describe('AuthService', () => {
  let service: AuthService

  const mockUser: User = {
    id: 1,
    email: 'test@example.com',
    username: 'testuser',
    password: 'hashedPassword',
    articles: [],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  }

  const mockUsersService = {
    create: jest.fn(),
    findByEmail: jest.fn(),
    findById: jest.fn(),
  }

  const mockJwtService = {
    sign: jest.fn(),
    decode: jest.fn(),
  }

  const mockCacheManager = {
    set: jest.fn(),
    get: jest.fn(),
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
      ],
    }).compile()

    service = module.get<AuthService>(AuthService)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('register', () => {
    it('должен зарегистрировать нового пользователя и вернуть токен', async () => {
      const createUserDto: CreateUserBodyDto = {
        email: 'newuser@example.com',
        username: 'newuser',
        password: 'password123',
      }

      const savedUser = {
        ...mockUser,
        ...createUserDto,
      }

      const accessToken = 'mock-access-token'

      mockUsersService.create.mockResolvedValue(savedUser)
      mockJwtService.sign.mockReturnValue(accessToken)

      const result = await service.register(createUserDto)

      expect(mockUsersService.create).toHaveBeenCalledWith(createUserDto)
      expect(mockJwtService.sign).toHaveBeenCalledWith({
        sub: savedUser.id,
        email: savedUser.email,
        username: savedUser.username,
      })
      expect(result).toEqual({
        access_token: accessToken,
        user: {
          id: savedUser.id,
          email: savedUser.email,
          username: savedUser.username,
        },
      })
    })
  })

  describe('login', () => {
    it('должен войти пользователя с правильными credentials', async () => {
      const loginDto: LoginBodyDto = {
        email: 'test@example.com',
        password: 'password123',
      }

      const accessToken = 'mock-access-token'

      mockUsersService.findByEmail.mockResolvedValue(mockUser)
      ;(bcrypt.compare as jest.Mock).mockResolvedValue(true)
      mockJwtService.sign.mockReturnValue(accessToken)

      const result = await service.login(loginDto)

      expect(mockUsersService.findByEmail).toHaveBeenCalledWith(loginDto.email)
      expect(bcrypt.compare).toHaveBeenCalledWith(
        loginDto.password,
        mockUser.password,
      )
      expect(mockJwtService.sign).toHaveBeenCalledWith({
        sub: mockUser.id,
        email: mockUser.email,
        username: mockUser.username,
      })
      expect(result).toEqual({
        access_token: accessToken,
        user: {
          id: mockUser.id,
          email: mockUser.email,
          username: mockUser.username,
        },
      })
    })

    it('должен выбросить UnauthorizedException если пользователь не найден', async () => {
      const loginDto: LoginBodyDto = {
        email: 'nonexistent@example.com',
        password: 'password123',
      }

      mockUsersService.findByEmail.mockResolvedValue(null)

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      )
      await expect(service.login(loginDto)).rejects.toThrow(
        'Invalid credentials',
      )
      expect(bcrypt.compare).not.toHaveBeenCalled()
      expect(mockJwtService.sign).not.toHaveBeenCalled()
    })

    it('должен выбросить UnauthorizedException если пароль неверный', async () => {
      const loginDto: LoginBodyDto = {
        email: 'test@example.com',
        password: 'wrongpassword',
      }

      mockUsersService.findByEmail.mockResolvedValue(mockUser)
      ;(bcrypt.compare as jest.Mock).mockResolvedValue(false)

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      )
      await expect(service.login(loginDto)).rejects.toThrow(
        'Invalid credentials',
      )
      expect(mockJwtService.sign).not.toHaveBeenCalled()
    })
  })

  describe('logout', () => {
    it('должен добавить токен в blacklist', async () => {
      const token = 'valid-token'
      const decoded = {
        exp: Math.floor(Date.now() / 1000) + 3600, // токен истекает через час
        iat: Math.floor(Date.now() / 1000),
      }

      mockJwtService.decode.mockReturnValue(decoded)

      await service.logout(token)

      expect(mockJwtService.decode).toHaveBeenCalledWith(token)
      expect(mockCacheManager.set).toHaveBeenCalledWith(
        `blacklist:${token}`,
        true,
        expect.any(Number),
      )
      expect(mockCacheManager.set).toHaveBeenCalledTimes(1)
    })

    it('не должен добавлять токен в blacklist если он уже истёк', async () => {
      const token = 'expired-token'
      const decoded = {
        exp: Math.floor(Date.now() / 1000) - 3600, // токен истёк час назад
        iat: Math.floor(Date.now() / 1000) - 7200,
      }

      mockJwtService.decode.mockReturnValue(decoded)

      await service.logout(token)

      expect(mockJwtService.decode).toHaveBeenCalledWith(token)
      expect(mockCacheManager.set).not.toHaveBeenCalled()
    })

    it('не должен добавлять токен в blacklist если декодирование не удалось', async () => {
      const token = 'invalid-token'

      mockJwtService.decode.mockReturnValue(null)

      await service.logout(token)

      expect(mockJwtService.decode).toHaveBeenCalledWith(token)
      expect(mockCacheManager.set).not.toHaveBeenCalled()
    })

    it('не должен добавлять токен в blacklist если нет exp в payload', async () => {
      const token = 'token-without-exp'
      const decoded = {
        iat: Math.floor(Date.now() / 1000),
      }

      mockJwtService.decode.mockReturnValue(decoded)

      await service.logout(token)

      expect(mockJwtService.decode).toHaveBeenCalledWith(token)
      expect(mockCacheManager.set).not.toHaveBeenCalled()
    })
  })

  describe('isTokenBlacklisted', () => {
    it('должен вернуть true если токен в blacklist', async () => {
      const token = 'blacklisted-token'

      mockCacheManager.get.mockResolvedValue(true)

      const result = await service.isTokenBlacklisted(token)

      expect(mockCacheManager.get).toHaveBeenCalledWith(`blacklist:${token}`)
      expect(result).toBe(true)
    })

    it('должен вернуть false если токен не в blacklist', async () => {
      const token = 'valid-token'

      mockCacheManager.get.mockResolvedValue(null)

      const result = await service.isTokenBlacklisted(token)

      expect(mockCacheManager.get).toHaveBeenCalledWith(`blacklist:${token}`)
      expect(result).toBe(false)
    })

    it('должен вернуть false если значение не true', async () => {
      const token = 'token'

      mockCacheManager.get.mockResolvedValue(false)

      const result = await service.isTokenBlacklisted(token)

      expect(mockCacheManager.get).toHaveBeenCalledWith(`blacklist:${token}`)
      expect(result).toBe(false)
    })
  })

  describe('validateUser', () => {
    it('должен вернуть пользователя по id', async () => {
      mockUsersService.findById.mockResolvedValue(mockUser)

      const result = await service.validateUser(1)

      expect(mockUsersService.findById).toHaveBeenCalledWith(1)
      expect(result).toEqual(mockUser)
    })

    it('должен вернуть null если пользователь не найден', async () => {
      mockUsersService.findById.mockResolvedValue(null)

      const result = await service.validateUser(999)

      expect(mockUsersService.findById).toHaveBeenCalledWith(999)
      expect(result).toBeNull()
    })
  })
})
