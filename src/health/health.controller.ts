import { Controller, Get } from '@nestjs/common'
import {
  DiskHealthIndicator,
  HealthCheck,
  HealthCheckService,
  HealthIndicatorFunction,
  HttpHealthIndicator,
  MemoryHealthIndicator,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus'

import { TypedConfigService } from '../configs'

@Controller('health')
export class HealthController {
  private readonly HEALTHY_MEMORY_HEAP_LIMIT: number
  private readonly HEALTHY_MEMORY_RSS_LIMIT: number
  private readonly HEALTHY_DISC_LIMIT: number

  constructor(
    private readonly health: HealthCheckService,
    private readonly http: HttpHealthIndicator,
    private readonly memory: MemoryHealthIndicator,
    private readonly disk: DiskHealthIndicator,
    private readonly configService: TypedConfigService,
    private readonly typeorm: TypeOrmHealthIndicator,
  ) {
    this.HEALTHY_MEMORY_HEAP_LIMIT = this.configService.get(
      'HEALTHY_MEMORY_HEAP_LIMIT',
    )

    this.HEALTHY_MEMORY_RSS_LIMIT = this.configService.get(
      'HEALTHY_MEMORY_RSS_LIMIT',
    )

    this.HEALTHY_DISC_LIMIT = this.configService.get('HEALTHY_DISC_LIMIT')
  }

  /**
   * @tag Health
   * @summary Health Check
   */
  @Get()
  @HealthCheck()
  async check() {
    // HTTP Health Check
    const pingCheck: HealthIndicatorFunction = () =>
      this.http.pingCheck('pingCheck', 'https://docs.nestjs.com')

    // Database Health Check
    const databaseCheck: HealthIndicatorFunction = () =>
      this.typeorm.pingCheck('database')

    // Memory Heap Health Check
    const memoryHeapCheck: HealthIndicatorFunction = () => {
      return this.HEALTHY_MEMORY_HEAP_LIMIT
        ? this.memory.checkHeap('memoryHeap', this.HEALTHY_MEMORY_HEAP_LIMIT)
        : { memoryHeap: { status: 'up' } }
    }

    // Memory Rss Health Check
    const memoryRssCheck: HealthIndicatorFunction = () => {
      return this.HEALTHY_MEMORY_RSS_LIMIT
        ? this.memory.checkRSS('memoryRss', this.HEALTHY_MEMORY_RSS_LIMIT)
        : { memoryRss: { status: 'up' } }
    }

    // Disk Health Check
    const diskCheck: HealthIndicatorFunction = () => {
      return this.HEALTHY_DISC_LIMIT
        ? this.disk.checkStorage('disk', {
            path: '/',
            thresholdPercent: this.HEALTHY_DISC_LIMIT,
          })
        : { disk: { status: 'up' } }
    }

    return this.health.check([
      pingCheck,
      databaseCheck,
      memoryHeapCheck,
      memoryRssCheck,
      diskCheck,
    ])
  }
}
