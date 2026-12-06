import { AuthRepository } from './auth/auth.repository';
import { Module, Controller, Get } from '@nestjs/common';
import { PrismaService } from './prisma';
import { JwtGuard } from './common';
import { AuthService } from './auth/auth.service';
import { AuthController } from './auth/auth.controller';
@Controller()
class HealthController {
  @Get('health') health() {
    return { status: 'ok', service: 'auth' };
  }
}
@Module({
  controllers: [AuthController, HealthController],
  providers: [AuthRepository, AuthService, PrismaService, JwtGuard],
})
export class AppModule {}
