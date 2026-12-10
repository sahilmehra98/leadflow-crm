import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { TaskModel } from '../common/models';
import { TasksService } from './tasks.service';
import { CreateTaskInput, TaskFilter, UpdateTaskInput } from './tasks.dto';

@UseGuards(GqlAuthGuard)
@Resolver(() => TaskModel)
export class TasksResolver {
  constructor(private readonly service: TasksService) {}

  @Query(() => [TaskModel])
  tasks(
    @CurrentUser() user: AuthUser,
    @Args('filter', { nullable: true }) filter?: TaskFilter,
  ) {
    return this.service.list(user, filter);
  }

  @Mutation(() => TaskModel)
  createTask(@CurrentUser() user: AuthUser, @Args('input') input: CreateTaskInput) {
    return this.service.create(user, input);
  }

  @Mutation(() => TaskModel)
  updateTask(@CurrentUser() user: AuthUser, @Args('input') input: UpdateTaskInput) {
    return this.service.update(user, input);
  }

  @Mutation(() => Boolean)
  deleteTask(@CurrentUser() user: AuthUser, @Args('id', { type: () => ID }) id: string) {
    return this.service.remove(user, id);
  }
}
