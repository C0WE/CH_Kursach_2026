import { UserResponse, TokenResponse } from './responses';
import { Controller, Get, Post, Body, Req, UseGuards, HttpCode } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOkResponse, ApiCreatedResponse } from '@nestjs/swagger';
import { AuthRequest, JwtGuard } from '../common';
import { LoginDto, RegisterDto } from './dto';
import { AuthService } from './auth.service';

@ApiTags('auth')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Post('register') @ApiCreatedResponse({ type: UserResponse }) register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }
  @Post('login') @HttpCode(200) @ApiOkResponse({ type: TokenResponse }) login(
    @Body() dto: LoginDto,
  ) {
    return this.auth.login(dto);
  }
  @Get('me') @ApiOkResponse({ type: UserResponse }) @UseGuards(JwtGuard) @ApiBearerAuth() me(
    @Req() req: AuthRequest,
  ) {
    return this.auth.me(req.actor!.sub);
  }
}
