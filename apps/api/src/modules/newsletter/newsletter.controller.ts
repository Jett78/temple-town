import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  Header,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { RequirePermissions } from '../../decorators/require-permissions.decorator';
import { NewsletterService } from './newsletter.service';
import { SubscribeNewsletterDto } from './dto/subscribe.dto';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';

const page = (title: string, body: string) => `
<!doctype html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${title}</title></head>
<body style="font-family: Arial, sans-serif; background:#fafafa; margin:0; padding:48px 16px;">
  <div style="max-width:480px; margin:0 auto; background:#fff; border:1px solid #e4e4e7; padding:40px 32px; text-align:center;">
    <h1 style="font-size:20px; margin:0 0 12px; color:#18181b;">${title}</h1>
    <p style="font-size:14px; line-height:1.6; color:#52525b; margin:0;">${body}</p>
  </div>
</body></html>`;

@ApiTags('Newsletter')
@Controller('newsletter')
export class NewsletterController {
  constructor(private readonly service: NewsletterService) {}

  // ── Public ───────────────────────────────────────────────────
  @AllowAnonymous()
  @Post('subscribe')
  @ApiOperation({ summary: 'Subscribe to the newsletter (public, from the footer)' })
  async subscribe(@Body() dto: SubscribeNewsletterDto) {
    const result = await this.service.subscribe(dto.email, dto.source);
    return { success: true, statusCode: 200, message: result.message, data: result };
  }

  @AllowAnonymous()
  @Get('unsubscribe')
  @Header('Content-Type', 'text/html')
  @ApiOperation({ summary: 'Unsubscribe via the link in a newsletter email' })
  @ApiQuery({ name: 'token', required: true })
  async unsubscribe(@Query('token') token: string) {
    const email = await this.service.unsubscribeByToken(token);
    if (!email) {
      return page('Link not valid', 'This unsubscribe link is not valid or has already been used.');
    }
    return page('You have been unsubscribed', `<strong>${email}</strong> will no longer receive our newsletter emails. Changed your mind? Subscribe again from the footer of our website.`);
  }

  // ── Admin: subscribers ───────────────────────────────────────
  @Get('subscribers')
  @RequirePermissions('newsletter.read')
  @ApiOperation({ summary: 'List newsletter subscribers (admin)' })
  async listSubscribers(@Query('skip') skip?: string, @Query('take') take?: string, @Query('search') search?: string) {
    const result = await this.service.listSubscribers({
      skip: skip ? parseInt(skip, 10) : 0,
      take: take ? parseInt(take, 10) : 50,
      search,
    });
    return { success: true, statusCode: 200, message: 'Subscribers fetched successfully', data: result };
  }

  @Delete('subscribers/:id')
  @RequirePermissions('newsletter.delete')
  @ApiOperation({ summary: 'Remove a subscriber (admin)' })
  @ApiParam({ name: 'id' })
  async deleteSubscriber(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.deleteSubscriber(id);
    return { success: true, statusCode: 200, message: 'Subscriber removed', data: result };
  }

  // ── Admin: campaigns ─────────────────────────────────────────
  @Get('campaigns')
  @RequirePermissions('newsletter.read')
  @ApiOperation({ summary: 'List newsletter campaigns (admin)' })
  async listCampaigns(@Query('skip') skip?: string, @Query('take') take?: string) {
    const result = await this.service.listCampaigns({
      skip: skip ? parseInt(skip, 10) : 0,
      take: take ? parseInt(take, 10) : 50,
    });
    return { success: true, statusCode: 200, message: 'Campaigns fetched successfully', data: result };
  }

  @Post('campaigns')
  @RequirePermissions('newsletter.create')
  @ApiOperation({ summary: 'Create a newsletter campaign draft (admin)' })
  async createCampaign(@Body() dto: CreateCampaignDto) {
    const result = await this.service.createCampaign(dto);
    return { success: true, statusCode: 201, message: 'Campaign created', data: result };
  }

  @Get('campaigns/:id')
  @RequirePermissions('newsletter.read')
  @ApiOperation({ summary: 'Get one campaign (admin)' })
  @ApiParam({ name: 'id' })
  async getCampaign(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.getCampaign(id);
    return { success: true, statusCode: 200, message: 'Campaign fetched successfully', data: result };
  }

  @Put('campaigns/:id')
  @RequirePermissions('newsletter.edit')
  @ApiOperation({ summary: 'Update a draft campaign (admin)' })
  @ApiParam({ name: 'id' })
  async updateCampaign(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCampaignDto) {
    const result = await this.service.updateCampaign(id, dto);
    return { success: true, statusCode: 200, message: 'Campaign updated', data: result };
  }

  @Delete('campaigns/:id')
  @RequirePermissions('newsletter.delete')
  @ApiOperation({ summary: 'Delete a campaign (admin)' })
  @ApiParam({ name: 'id' })
  async deleteCampaign(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.deleteCampaign(id);
    return { success: true, statusCode: 200, message: 'Campaign deleted', data: result };
  }

  @Post('campaigns/:id/send')
  @RequirePermissions('newsletter.edit')
  @ApiOperation({ summary: 'Send a draft campaign to all active subscribers (admin)' })
  @ApiParam({ name: 'id' })
  async sendCampaign(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.sendCampaign(id);
    return { success: true, statusCode: 200, message: 'Campaign sent', data: result };
  }
}
