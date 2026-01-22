import { CacheInterceptor } from '@nestjs/cache-manager'
import { ExecutionContext, Injectable } from '@nestjs/common'
import { FastifyRequest } from 'fastify'

@Injectable()
export class HttpCacheInterceptor extends CacheInterceptor {
  trackBy(context: ExecutionContext): string | undefined {
    const request = context.switchToHttp().getRequest<FastifyRequest>()

    if (request.method !== 'GET') {
      return undefined
    }

    const url = request.url
    const params = request.params ? JSON.stringify(request.params) : ''

    return params ? `${url}:${params}` : url
  }
}
