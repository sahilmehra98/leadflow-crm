import { NotFoundException, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { eq } from 'drizzle-orm';
import { AuthPayload, LoginInput, RegisterInput } from './auth.dto';
import { AuthService } from './auth.service';
import { AuthUser, CurrentUser } from './current-user.decorator';
import { GqlAuthGuard } from './gql-auth.guard';
import { UserModel, WorkspaceModel } from '../common/models';
import { Database, InjectDb } from '../db/db.module';
import { workspaces } from '../db/schema';

@Resolver()
export class AuthResolver {
  constructor(
    private readonly auth: AuthService,
    @InjectDb() private readonly db: Database,
  ) {}

  @Mutation(() => AuthPayload)
  register(@Args('input') input: RegisterInput) {
    return this.auth.register(input);
  }

  @Mutation(() => AuthPayload)
  login(@Args('input') input: LoginInput) {
    return this.auth.login(input);
  }

  @Mutation(() => AuthPayload, {
    description: 'Log into the seeded demo workspace without a password',
  })
  demoLogin() {
    return this.auth.demoLogin();
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => UserModel)
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => WorkspaceModel)
  async workspace(@CurrentUser() user: AuthUser) {
    const [ws] = await this.db.select().from(workspaces).where(eq(workspaces.id, user.workspaceId));
    if (!ws) throw new NotFoundException('Workspace not found');
    return ws;
  }
}
