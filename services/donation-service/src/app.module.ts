import { DonationRepository } from './donations/donation.repository';
import { Module, Controller, Get } from '@nestjs/common';
import { PrismaService } from './prisma';
import { JwtGuard } from './common';
import { DonationService } from './donations/donation.service';
import { DonationController } from './donations/donation.controller';
import { CampaignClient } from './campaign-client';
import { PaymentProvider, DemoPaymentAdapter } from './payment';
@Controller()
class HealthController {
  @Get('health') health() {
    return { status: 'ok', service: 'donation' };
  }
}
@Module({
  controllers: [DonationController, HealthController],
  providers: [
    DonationRepository,
    DonationService,
    PrismaService,
    CampaignClient,
    JwtGuard,
    { provide: PaymentProvider, useClass: DemoPaymentAdapter },
  ],
})
export class AppModule {}
