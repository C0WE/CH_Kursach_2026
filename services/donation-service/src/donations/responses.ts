import { ApiProperty } from '@nestjs/swagger';
export class DonationResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ format: 'uuid' }) userId: string;
  @ApiProperty({ format: 'uuid' }) campaignId: string;
  @ApiProperty({ type: 'integer', example: 100000 }) amountMinor: number;
  @ApiProperty({ enum: ['RUB'] }) currency: string;
  @ApiProperty({ enum: ['pending', 'success', 'failed'] }) status: string;
  @ApiProperty({ format: 'date-time' }) createdAt: string;
  @ApiProperty({ format: 'date-time', nullable: true }) paidAt: string | null;
}
export class TotalResponse {
  @ApiProperty({ format: 'uuid' }) campaignId: string;
  @ApiProperty({
    type: 'string',
    example: '100000',
    description: 'Сумма в копейках строкой: сохраняет точность BIGINT',
  })
  amountMinor: string;
  @ApiProperty({ enum: ['RUB'] }) currency: string;
  @ApiProperty({ type: 'integer' }) donationsCount: number;
}
