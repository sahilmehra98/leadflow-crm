import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { and, asc, count, eq } from 'drizzle-orm';
import { Database, InjectDb } from '../db/db.module';
import { users } from '../db/schema';
import { ActivityService } from '../activity/activity.service';
import { AuthUser } from '../auth/current-user.decorator';
import { publicUserColumns } from '../auth/gql-auth.guard';
import { AddMemberInput, ChangeRoleInput } from './team.dto';

@Injectable()
export class TeamService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly activity: ActivityService,
  ) {}

  members(user: AuthUser) {
    return this.db
      .select(publicUserColumns)
      .from(users)
      .where(eq(users.workspaceId, user.workspaceId))
      .orderBy(asc(users.role), asc(users.createdAt));
  }

  /**
   * Adds a member with a generated temporary password. (A production version
   * would send an email invite instead; kept simple for the demo.)
   */
  async add(admin: AuthUser, input: AddMemberInput) {
    const email = input.email.toLowerCase().trim();
    const [exists] = await this.db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (exists) throw new ConflictException('A user with this email already exists');

    const temporaryPassword = randomBytes(6).toString('base64url');
    const [user] = await this.db
      .insert(users)
      .values({
        email,
        name: input.name.trim(),
        role: input.role,
        passwordHash: await bcrypt.hash(temporaryPassword, 10),
        workspaceId: admin.workspaceId,
      })
      .returning(publicUserColumns);
    await this.activity.log(
      admin.workspaceId,
      admin.id,
      'MEMBER_ADDED',
      `${admin.name} added ${user.name} to the team`,
    );
    return { user, temporaryPassword };
  }

  async changeRole(admin: AuthUser, input: ChangeRoleInput) {
    const target = await this.find(admin, input.userId);
    if (target.role === 'ADMIN' && input.role !== 'ADMIN') {
      await this.assertNotLastAdmin(admin.workspaceId);
    }
    const [user] = await this.db
      .update(users)
      .set({ role: input.role })
      .where(eq(users.id, target.id))
      .returning(publicUserColumns);
    return user;
  }

  async remove(admin: AuthUser, userId: string) {
    if (userId === admin.id) throw new BadRequestException('You cannot remove yourself');
    const target = await this.find(admin, userId);
    if (target.role === 'ADMIN') await this.assertNotLastAdmin(admin.workspaceId);
    await this.db.delete(users).where(eq(users.id, target.id));
    return true;
  }

  private async find(admin: AuthUser, userId: string) {
    const [user] = await this.db
      .select(publicUserColumns)
      .from(users)
      .where(and(eq(users.id, userId), eq(users.workspaceId, admin.workspaceId)));
    if (!user) throw new NotFoundException('Team member not found');
    return user;
  }

  private async assertNotLastAdmin(workspaceId: string) {
    const [{ admins }] = await this.db
      .select({ admins: count() })
      .from(users)
      .where(and(eq(users.workspaceId, workspaceId), eq(users.role, 'ADMIN')));
    if (admins <= 1) throw new BadRequestException('A workspace needs at least one admin');
  }
}
