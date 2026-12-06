import { CampaignResponse, EligibilityResponse } from './responses';
import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseUUIDPipe,
  Query,
  Req,
  UseGuards,
  Headers,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiHeader,
} from '@nestjs/swagger';
import { AuthRequest, actor, JwtGuard } from '../common';
import { CreateDto, UpdateDto, StatusDto, ListDto } from './dto';
import { CampaignService } from './campaign.service';

@ApiTags('campaigns')
@Controller('api/campaigns')
export class CampaignController {
  constructor(private readonly campaigns: CampaignService) {}
  @Get() @ApiOkResponse({ type: [CampaignResponse] }) list(
    @Query() query: ListDto,
    @Req() req: AuthRequest,
  ) {
    return this.campaigns.list(query, actor(req, false));
  }
  @Get(':id') @ApiOkResponse({ type: CampaignResponse }) get(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthRequest,
  ) {
    return this.campaigns.get(id, actor(req, false));
  }
  @Post()
  @ApiCreatedResponse({ type: CampaignResponse })
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  create(@Body() dto: CreateDto, @Req() req: AuthRequest) {
    return this.campaigns.create(dto, req.actor!);
  }
  @Patch(':id')
  @ApiOkResponse({ type: CampaignResponse })
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDto, @Req() req: AuthRequest) {
    return this.campaigns.update(id, dto, req.actor!);
  }
  @Patch(':id/status')
  @ApiOkResponse({ type: CampaignResponse })
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  status(@Param('id', ParseUUIDPipe) id: string, @Body() dto: StatusDto, @Req() req: AuthRequest) {
    return this.campaigns.transition(id, dto.status, req.actor!);
  }
}
@Controller('internal/campaigns')
export class InternalController {
  constructor(private readonly campaigns: CampaignService) {}
  @Get(':id/eligibility')
  @ApiOkResponse({ type: EligibilityResponse })
  @ApiHeader({ name: 'X-Service-Token', required: true })
  eligibility(@Param('id', ParseUUIDPipe) id: string, @Headers('x-service-token') token?: string) {
    return this.campaigns.eligibility(id, token);
  }
}
