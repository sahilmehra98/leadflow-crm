import { Field, InputType, ObjectType } from '@nestjs/graphql';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { UserModel, WorkspaceModel } from '../common/models';

@InputType()
export class RegisterInput {
  @Field() @IsString() @MinLength(2) @MaxLength(80) name: string;
  @Field() @IsEmail() email: string;
  @Field() @IsString() @MinLength(8) @MaxLength(100) password: string;
  @Field() @IsString() @MinLength(2) @MaxLength(80) workspaceName: string;
}

@InputType()
export class LoginInput {
  @Field() @IsEmail() email: string;
  @Field() @IsString() @MinLength(1) password: string;
}

@ObjectType()
export class AuthPayload {
  @Field() accessToken: string;
  @Field(() => UserModel) user: UserModel;
  @Field(() => WorkspaceModel) workspace: WorkspaceModel;
}
