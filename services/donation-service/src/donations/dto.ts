import { ApiProperty } from '@nestjs/swagger';
import { Equals, IsInt, IsUUID, Max, Min } from 'class-validator';

export class CreateDto {
  @ApiProperty() @IsUUID() campaignId: string;
  @ApiProperty({ minimum: 100, maximum: 1000000 })
  @IsInt()
  @Min(100)
  @Max(1000000)
  amountMinor: number;
  @ApiProperty({ default: 'RUB' }) @Equals('RUB') currency: string;
}
