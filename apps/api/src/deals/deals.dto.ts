import { Field, ID, InputType, Int, PartialType } from '@nestjs/graphql';
import {
  IsDate,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { DealStage } from '../common/enums';

@InputType()
export class CreateDealInput {
  @Field() @IsString() @MinLength(1) @MaxLength(160) title: string;
  @Field(() => Int) @IsInt() @Min(0) @Max(100_000_000) value: number;
  @Field() @IsString() clientId: string;
  @Field(() => DealStage, { nullable: true }) @IsOptional() @IsEnum(DealStage) stage?: DealStage;
  @Field({ nullable: true }) @IsOptional() @IsString() ownerId?: string;
  @Field({ nullable: true })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  expectedCloseDate?: Date;
}

@InputType()
export class UpdateDealInput extends PartialType(CreateDealInput) {
  @Field(() => ID) @IsString() id: string;
}

@InputType()
export class MoveDealInput {
  @Field(() => ID) @IsString() id: string;
  @Field(() => DealStage) @IsEnum(DealStage) stage: DealStage;
  @Field(() => Int, { description: 'Zero-based index inside the target column' })
  @IsInt()
  @Min(0)
  position: number;
}
