import {
  ConflictException,
  Controller,
  Headers,
  HttpCode,
  Post,
  RawBodyRequest,
  Req,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { Request } from 'express';
import { GithubWebhookService } from './github-webhook.service';

@Controller('webhooks/github')
export class GithubWebhookController {
  constructor(private readonly webhooks: GithubWebhookService) {}

  @Post()
  @HttpCode(202)
  async receive(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-hub-signature-256') signature?: string,
    @Headers('x-github-delivery') deliveryId?: string,
    @Headers('x-github-event') eventName?: string,
  ) {
    if (!deliveryId || !eventName) {
      throw new BadRequestException('Missing GitHub delivery headers');
    }

    const valid = this.webhooks.verifySignature(request.rawBody, signature);
    if (!valid) {
      throw new UnauthorizedException('Invalid GitHub webhook signature');
    }

    const payload = request.body as Record<string, unknown>;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new ConflictException('Webhook payload must be a JSON object');
    }

    const action =
      typeof payload.action === 'string' ? payload.action : undefined;

    return this.webhooks.recordDelivery({
      deliveryId,
      eventName,
      action,
      payload,
    });
  }
}
