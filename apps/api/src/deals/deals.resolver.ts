import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { DealModel } from '../common/models';
import { DealsService } from './deals.service';
import { CreateDealInput, MoveDealInput, UpdateDealInput } from './deals.dto';

@UseGuards(GqlAuthGuard)
@Resolver(() => DealModel)
export class DealsResolver {
  constructor(private readonly service: DealsService) {}

  @Query(() => [DealModel])
  deals(
    @CurrentUser() user: AuthUser,
    @Args('clientId', { nullable: true }) clientId?: string,
  ) {
    return this.service.list(user, clientId);
  }

  @Query(() => DealModel)
  deal(@CurrentUser() user: AuthUser, @Args('id', { type: () => ID }) id: string) {
    return this.service.get(user, id);
  }

  @Mutation(() => DealModel)
  createDeal(@CurrentUser() user: AuthUser, @Args('input') input: CreateDealInput) {
    return this.service.create(user, input);
  }

  @Mutation(() => DealModel)
  updateDeal(@CurrentUser() user: AuthUser, @Args('input') input: UpdateDealInput) {
    return this.service.update(user, input);
  }

  @Mutation(() => DealModel)
  moveDeal(@CurrentUser() user: AuthUser, @Args('input') input: MoveDealInput) {
    return this.service.move(user, input);
  }

  @Mutation(() => Boolean)
  deleteDeal(@CurrentUser() user: AuthUser, @Args('id', { type: () => ID }) id: string) {
    return this.service.remove(user, id);
  }
}
