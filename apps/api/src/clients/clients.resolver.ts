import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { ClientModel } from '../common/models';
import { ClientsService } from './clients.service';
import { CreateClientInput, UpdateClientInput } from './clients.dto';

@UseGuards(GqlAuthGuard)
@Resolver(() => ClientModel)
export class ClientsResolver {
  constructor(private readonly service: ClientsService) {}

  @Query(() => [ClientModel])
  clients(
    @CurrentUser() user: AuthUser,
    @Args('search', { nullable: true }) search?: string,
  ) {
    return this.service.list(user, search);
  }

  @Query(() => ClientModel)
  client(@CurrentUser() user: AuthUser, @Args('id', { type: () => ID }) id: string) {
    return this.service.get(user, id);
  }

  @Mutation(() => ClientModel)
  createClient(@CurrentUser() user: AuthUser, @Args('input') input: CreateClientInput) {
    return this.service.create(user, input);
  }

  @Mutation(() => ClientModel)
  updateClient(@CurrentUser() user: AuthUser, @Args('input') input: UpdateClientInput) {
    return this.service.update(user, input);
  }

  @Mutation(() => Boolean)
  deleteClient(@CurrentUser() user: AuthUser, @Args('id', { type: () => ID }) id: string) {
    return this.service.remove(user, id);
  }
}
