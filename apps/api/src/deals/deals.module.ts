import { Module } from '@nestjs/common';
import { DealsResolver } from './deals.resolver';
import { DealsService } from './deals.service';

@Module({
  providers: [DealsService, DealsResolver],
})
export class DealsModule {}
