import { DonationResponse, TotalResponse } from './responses';
import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  UseGuards,
  Param,
  ParseUUIDPipe,
  HttpCode,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOkResponse, ApiCreatedResponse } from '@nestjs/swagger';
import { AuthRequest, JwtGuard } from '../common';
import { CreateDto } from './dto';
import { DonationService } from './donation.service';

@ApiTags('donations')
@Controller('api/donations')
export class DonationController {
  constructor(private readonly donations: DonationService) {}
  @Post()
  @ApiCreatedResponse({ type: DonationResponse })
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  create(@Body() dto: CreateDto, @Req() req: AuthRequest) {
    return this.donations.create(dto, req.actor!.sub);
  }
  @Get('my')
  @ApiOkResponse({ type: [DonationResponse] })
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  mine(@Req() req: AuthRequest) {
    return this.donations.mine(req.actor!.sub);
  }
  @Get('campaign/:id/total') @ApiOkResponse({ type: TotalResponse }) total(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.donations.total(id);
  }
  @Post(':id/confirm-demo')
  @HttpCode(200)
  @ApiOkResponse({ type: DonationResponse })
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  confirm(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    return this.donations.confirm(id, req.actor!.sub);
  }
}
