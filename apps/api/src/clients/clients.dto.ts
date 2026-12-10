import { Field, ID, InputType, PartialType } from '@nestjs/graphql';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

@InputType()
export class CreateClientInput {
  @Field() @IsString() @MinLength(1) @MaxLength(120) name: string;
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(120) company?: string;
  @Field({ nullable: true }) @IsOptional() @IsEmail() email?: string;
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(40) phone?: string;
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(80) industry?: string;
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(2000) notes?: string;
}

@InputType()
export class UpdateClientInput extends PartialType(CreateClientInput) {
  @Field(() => ID) @IsString() id: string;
}
