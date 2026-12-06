import { ApiProperty } from '@nestjs/swagger';
export class CampaignResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ format: 'uuid' }) creatorId: string;
  @ApiProperty() title: string;
  @ApiProperty() description: string;
  @ApiProperty({ type: 'integer', example: 100000 }) goalAmountMinor: number;
  @ApiProperty({ enum: ['RUB'] }) currency: string;
  @ApiProperty({ enum: ['pending', 'active', 'rejected', 'completed'] }) status: string;
  @ApiProperty({ format: 'date-time' }) createdAt: string;
  @ApiProperty({ format: 'date-time' }) updatedAt: string;
}
export class EligibilityResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ enum: ['pending', 'active', 'rejected', 'completed'] }) status: string;
  @ApiProperty({ enum: ['RUB'] }) currency: string;
  @ApiProperty() acceptsDonations: boolean;
}
