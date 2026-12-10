import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { Role } from '../db/schema';

/** The authenticated user, as stored on the request by GqlAuthGuard. */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  workspaceId: string;
  createdAt: Date;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser => {
    const ctx = GqlExecutionContext.create(context);
    return ctx.getContext().req.user;
  },
);
