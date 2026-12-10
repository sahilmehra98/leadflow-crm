import { Field, ID, InputType, PartialType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { TaskPriority, TaskStatus } from '../common/enums';

@InputType()
export class CreateTaskInput {
  @Field() @IsString() @MinLength(1) @MaxLength(200) title: string;
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @Field(() => TaskStatus, { nullable: true }) @IsOptional() @IsEnum(TaskStatus) status?: TaskStatus;
  @Field(() => TaskPriority, { nullable: true })
  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;
  @Field({ nullable: true }) @IsOptional() @Type(() => Date) @IsDate() dueDate?: Date;
  @Field({ nullable: true }) @IsOptional() @IsString() assigneeId?: string;
  @Field({ nullable: true }) @IsOptional() @IsString() clientId?: string;
  @Field({ nullable: true }) @IsOptional() @IsString() dealId?: string;
}

@InputType()
export class UpdateTaskInput extends PartialType(CreateTaskInput) {
  @Field(() => ID) @IsString() id: string;
}

@InputType()
export class TaskFilter {
  @Field(() => TaskStatus, { nullable: true }) @IsOptional() @IsEnum(TaskStatus) status?: TaskStatus;
  @Field({ nullable: true, description: 'Only tasks assigned to the current user' })
  @IsOptional()
  mine?: boolean;
  @Field({ nullable: true }) @IsOptional() @IsString() clientId?: string;
}
