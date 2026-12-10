import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { Database, InjectDb } from '../db/db.module';
import { users, workspaces } from '../db/schema';
import { publicUserColumns } from './gql-auth.guard';
import { LoginInput, RegisterInput } from './auth.dto';

export const DEMO_EMAIL = 'demo@leadflow.app';
export const DEMO_PASSWORD = 'demo1234';

@Injectable()
export class AuthService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly jwt: JwtService,
  ) {}

  /** Creates a new workspace with the registering user as its admin. */
  async register(input: RegisterInput) {
    const email = input.email.toLowerCase().trim();
    const [exists] = await this.db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (exists) throw new ConflictException('An account with this email already exists');

    const passwordHash = await bcrypt.hash(input.password, 10);
    const userId = await this.db.transaction(async (tx) => {
      const [ws] = await tx
        .insert(workspaces)
        .values({ name: input.workspaceName.trim() })
        .returning();
      const [user] = await tx
        .insert(users)
        .values({ email, name: input.name.trim(), passwordHash, role: 'ADMIN', workspaceId: ws.id })
        .returning({ id: users.id });
      return user.id;
    });
    return this.issue(userId);
  }

  async login(input: LoginInput) {
    const email = input.email.toLowerCase().trim();
    const [user] = await this.db.select().from(users).where(eq(users.email, email));
    // Same message for unknown email and wrong password, so accounts can't be probed.
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new UnauthorizedException('Incorrect email or password');
    }
    return this.issue(user.id);
  }

  /** One-click login into the seeded demo workspace (used on the login page). */
  demoLogin() {
    return this.login({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
  }

  private async issue(userId: string) {
    const [user] = await this.db.select(publicUserColumns).from(users).where(eq(users.id, userId));
    const [workspace] = await this.db
      .select()
      .from(workspaces)
      .where(eq(workspaces.id, user.workspaceId));
    const accessToken = await this.jwt.signAsync({ sub: user.id });
    return { accessToken, user, workspace };
  }
}
