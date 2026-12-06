import { CampaignRepository } from './campaigns/campaign.repository';
import { Module, Controller, Get } from '@nestjs/common';
import { PrismaService } from './prisma';
import { JwtGuard } from './common';
import { CampaignService } from './campaigns/campaign.service';
import { CampaignController, InternalController } from './campaigns/campaign.controller';
@Controller()
class HealthController {
  @Get('health') health() {
    return { status: 'ok', service: 'campaign' };
  }
}
@Module({
  controllers: [CampaignController, InternalController, HealthController],
  providers: [CampaignRepository, CampaignService, PrismaService, JwtGuard],
})
export class AppModule {}
