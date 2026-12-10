import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { DbModule } from './db/db.module';
import { AuthModule } from './auth/auth.module';
import { ClientsModule } from './clients/clients.module';
import { DealsModule } from './deals/deals.module';
import { TasksModule } from './tasks/tasks.module';
import { TeamModule } from './team/team.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ActivityModule } from './activity/activity.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'schema.gql'),
      sortSchema: true,
      playground: false,
      introspection: true,
      context: ({ req }: { req: unknown }) => ({ req }),
      // Surface class-validator messages ("email must be an email") instead of
      // the generic "Bad Request Exception".
      formatError: (formatted) => {
        const original = formatted.extensions?.originalError as
          | { message?: string | string[] }
          | undefined;
        const detail = original?.message;
        return {
          ...formatted,
          message: Array.isArray(detail) ? detail.join(', ') : (detail ?? formatted.message),
          extensions: { code: formatted.extensions?.code },
        };
      },
    }),
    DbModule,
    ActivityModule,
    AuthModule,
    ClientsModule,
    DealsModule,
    TasksModule,
    TeamModule,
    DashboardModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
