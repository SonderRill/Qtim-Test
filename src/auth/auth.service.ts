import { CACHE_MANAGER } from '@nestjs/cache-manager'
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcrypt'
import { Cache } from 'cache-manager'

import { UsersService } from '../users/users.service'
import { AuthOutputDto } from './dto/auth-output.dto'
import { CreateUserBodyDto } from './dto/create-user-body.dto'
import { LoginBodyDto } from './dto/login-body.dto'

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  async register(createUserDto: CreateUserBodyDto): Promise<AuthOutputDto> {
    const savedUser = await this.usersService.create(createUserDto)

    const payload = {
      sub: savedUser.id,
      email: savedUser.email,
      username: savedUser.username,
    }

    const accessToken = this.jwtService.sign(payload)

    return {
      access_token: accessToken,
      user: {
        id: savedUser.id,
        email: savedUser.email,
        username: savedUser.username,
      },
    }
  }

  async login(loginDto: LoginBodyDto): Promise<AuthOutputDto> {
    const user = await this.usersService.findByEmail(loginDto.email)

    if (!user) {
      throw new UnauthorizedException('Invalid credentials')
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    )

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials')
    }

    const payload = {
      sub: user.id,
      email: user.email,
      username: user.username,
    }

    const accessToken = this.jwtService.sign(payload)

    return {
      access_token: accessToken,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
      },
    }
  }

  async logout(token: string): Promise<void> {
    // Декодируем токен, чтобы получить время истечения
    const decoded = this.jwtService.decode(token) as {
      exp?: number
      iat?: number
    }

    if (!decoded || !decoded.exp) {
      return
    }

    // Вычисляем TTL (время до истечения токена в секундах)
    const now = Math.floor(Date.now() / 1000)
    const ttl = decoded.exp - now

    // Если токен уже истёк, не добавляем в blacklist
    if (ttl <= 0) {
      return
    }

    // Сохраняем токен в blacklist с TTL равным времени до истечения
    await this.cacheManager.set(`blacklist:${token}`, true, ttl * 1000)
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    const blacklisted = await this.cacheManager.get<boolean>(
      `blacklist:${token}`,
    )
    return blacklisted === true
  }

  async validateUser(userId: number) {
    return this.usersService.findById(userId)
  }
}
