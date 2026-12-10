import { Field, ID, InputType, ObjectType } from '@nestjs/graphql';
import { IsEmail, IsEnum, IsString, MaxLength, MinLength } from 'class-validator';
import { Role } from '../common/enums';
import { UserModel } from '../common/models';

@InputType()
export class AddMemberInput {
  @Field() @IsString() @MinLength(2) @MaxLength(80) name: string;
  @Field() @IsEmail() email: string;
  @Field(() => Role) @IsEnum(Role) role: Role;
}

@InputType()
export class ChangeRoleInput {
  @Field(() => ID) @IsString() userId: string;
  @Field(() => Role) @IsEnum(Role) role: Role;
}

@ObjectType()
export class AddMemberPayload {
  @Field(() => UserModel) user: UserModel;
  @Field({ description: 'Shown once so the admin can share it with the new member' })
  temporaryPassword: string;
}
