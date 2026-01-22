import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { FastifyRequest } from 'fastify'
import { ExtractJwt, Strategy } from 'passport-jwt'

import { TypedConfigService } from '../../configs'
import { AuthService } from '../auth.service'

export interface JwtPayload {
  sub: number
  email: string
  username: string
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: TypedConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get('JWT_SECRET'),
      passReqToCallback: true,
    })
  }

  async validate(
    request: FastifyRequest,
    payload: JwtPayload,
  ): Promise<{ id: number; email: string; username: string }> {
    // Получаем токен из заголовка Authorization
    const authHeader = request.headers.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7)
      // Проверяем, не находится ли токен в blacklist
      const isBlacklisted = await this.authService.isTokenBlacklisted(token)
      if (isBlacklisted) {
        throw new UnauthorizedException('Token has been revoked')
      }
    }

    const user = await this.authService.validateUser(payload.sub)

    if (!user) {
      throw new UnauthorizedException()
    }

    return {
      id: user.id,
      email: user.email,
      username: user.username,
    }
  }
}
