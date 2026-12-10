import { Controller, Get } from '@nestjs/common';

/** Plain REST endpoint used by hosting platforms (e.g. Render) for health checks. */
@Controller()
export class HealthController {
  @Get('health')
  health() {
    return { status: 'ok', time: new Date().toISOString() };
  }
}
