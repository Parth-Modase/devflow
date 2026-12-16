import {
  ConflictException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GithubWebhookService {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  verifySignature(rawBody: Buffer | undefined, signature: string | undefined) {
    const secret = this.config.get<string>('GITHUB_WEBHOOK_SECRET');
    if (!secret) {
      throw new ServiceUnavailableException(
        'GitHub webhook secret is not configured',
      );
    }
    if (!rawBody || !signature || !signature.startsWith('sha256=')) {
      throw new ConflictException('Missing or invalid webhook signature');
    }

    const expected = Buffer.from(
      'sha256=' +
        createHmac('sha256', secret).update(rawBody).digest('hex'),
      'utf8',
    );
    const received = Buffer.from(signature, 'utf8');

    return (
      expected.length === received.length &&
      timingSafeEqual(expected, received)
    );
  }

  async recordDelivery(input: {
    deliveryId: string;
    eventName: string;
    action?: string;
    payload: Record<string, unknown>;
  }) {
    const repositoryPayload = input.payload.repository as
      | { full_name?: string }
      | undefined;
    const fullName = repositoryPayload?.full_name;

    const repository = fullName
      ? await this.prisma.connectedRepository.findUnique({
          where: { fullName },
          select: { id: true },
        })
      : null;

    try {
      const delivery = await this.prisma.webhookEvent.create({
        data: {
          deliveryId: input.deliveryId,
          eventName: input.eventName,
          action: input.action,
          payload: input.payload as Prisma.InputJsonValue,
          repositoryId: repository?.id,
        },
        select: {
          id: true,
          deliveryId: true,
          eventName: true,
          receivedAt: true,
        },
      });
      return { accepted: true, duplicate: false, delivery };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return { accepted: true, duplicate: true };
      }
      throw error;
    }
  }
}
