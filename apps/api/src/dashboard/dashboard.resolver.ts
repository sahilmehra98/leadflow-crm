import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { DashboardStats } from './dashboard.models';
import { DashboardService } from './dashboard.service';

@UseGuards(GqlAuthGuard)
@Resolver()
export class DashboardResolver {
  constructor(private readonly service: DashboardService) {}

  @Query(() => DashboardStats)
  dashboard(@CurrentUser() user: AuthUser) {
    return this.service.stats(user);
  }
}
