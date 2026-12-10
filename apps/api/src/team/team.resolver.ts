import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';

import { GqlAuthGuard, Roles } from '../auth/gql-auth.guard';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { UserModel } from '../common/models';
import { TeamService } from './team.service';
import { AddMemberInput, AddMemberPayload, ChangeRoleInput } from './team.dto';

@UseGuards(GqlAuthGuard)
@Resolver()
export class TeamResolver {
  constructor(private readonly service: TeamService) {}

  @Query(() => [UserModel])
  teamMembers(@CurrentUser() user: AuthUser) {
    return this.service.members(user);
  }

  @Roles('ADMIN')
  @Mutation(() => AddMemberPayload)
  addTeamMember(@CurrentUser() user: AuthUser, @Args('input') input: AddMemberInput) {
    return this.service.add(user, input);
  }

  @Roles('ADMIN')
  @Mutation(() => UserModel)
  changeMemberRole(@CurrentUser() user: AuthUser, @Args('input') input: ChangeRoleInput) {
    return this.service.changeRole(user, input);
  }

  @Roles('ADMIN')
  @Mutation(() => Boolean)
  removeTeamMember(
    @CurrentUser() user: AuthUser,
    @Args('userId', { type: () => ID }) userId: string,
  ) {
    return this.service.remove(user, userId);
  }
}
