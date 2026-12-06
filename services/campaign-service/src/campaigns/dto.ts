import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  MinLength,
  MaxLength,
  IsInt,
  Min,
  Max,
  Equals,
  IsIn,
  Matches,
} from 'class-validator';
import { CampaignStatus } from '@prisma/client';

export class CreateDto {
  @ApiProperty() @IsString() @MinLength(5) @MaxLength(160) @Matches(/\S/) title: string;
  @ApiProperty() @IsString() @MinLength(30) @MaxLength(15000) @Matches(/\S/) description: string;
  @ApiProperty() @IsInt() @Min(100) @Max(100000000000) goalAmountMinor: number;
  @ApiProperty({ default: 'RUB' }) @Equals('RUB') currency: string;
}
export class UpdateDto extends PartialType(CreateDto, { skipNullProperties: false }) {}
export class StatusDto {
  @ApiProperty({ enum: ['active', 'rejected', 'completed'] })
  @IsIn(['active', 'rejected', 'completed'])
  status: CampaignStatus;
}
export class ListDto {
  @ApiPropertyOptional({ enum: ['true', 'false'] })
  @IsIn(['true', 'false', undefined])
  mine?: string;
  @ApiPropertyOptional({ enum: ['pending', 'active', 'rejected', 'completed'] })
  @IsIn(['pending', 'active', 'rejected', 'completed', undefined])
  status?: CampaignStatus;
}
