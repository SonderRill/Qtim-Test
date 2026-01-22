import { TypedBody } from '@nestia/core'
import { Controller, Post, Req, UseGuards } from '@nestjs/common'
import { FastifyRequest } from 'fastify'

import { AuthService } from './auth.service'
import { AuthOutputDto } from './dto/auth-output.dto'
import { CreateUserBodyDto } from './dto/create-user-body.dto'
import { LoginBodyDto } from './dto/login-body.dto'
import { JwtAuthGuard } from './guards/jwt-auth.guard'

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * @tag Auth
   * @summary Register new user
   */
  @Post('register')
  async register(
    @TypedBody() createUserDto: CreateUserBodyDto,
  ): Promise<AuthOutputDto> {
    return this.authService.register(createUserDto)
  }

  /**
   * @tag Auth
   * @summary Login user
   */
  @Post('login')
  async login(@TypedBody() loginDto: LoginBodyDto): Promise<AuthOutputDto> {
    return this.authService.login(loginDto)
  }

  /**
   * @tag Auth
   * @summary Logout user
   * @security bearer
   */
  @Post('logout')
  @UseGuards(JwtAuthGuard)
  async logout(@Req() request: FastifyRequest): Promise<{ message: string }> {
    const authHeader = request.headers.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7)
      await this.authService.logout(token)
    }

    return { message: 'Successfully logged out' }
  }
}
