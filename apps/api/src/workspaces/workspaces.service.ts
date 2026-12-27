import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';

type EventPayload = {
  repository?: { full_name?: string };
  sender?: { login?: string };
  pull_request?: { number?: number; title?: string; html_url?: string };
  issue?: { number?: number; title?: string; html_url?: string };
  review?: { state?: string };
};

@Injectable()
export class WorkspacesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.workspace.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { memberships: true, repositories: true } } },
    });
  }

  async getActivity(workspaceId: string, pageValue: string, limitValue: string) {
    const page = Number(pageValue);
    const limit = Number(limitValue);
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException('page must be positive and limit must be between 1 and 100');
    }
    const where = { repository: { workspaceId } };
    const [events, total] = await Promise.all([
      this.prisma.webhookEvent.findMany({
        where,
        orderBy: { receivedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: { id: true, eventName: true, action: true, payload: true, receivedAt: true, processedAt: true, repository: { select: { fullName: true } } },
      }),
      this.prisma.webhookEvent.count({ where }),
    ]);

    return {
      data: events.map((event) => {
        const payload = event.payload as EventPayload;
        const item = payload.pull_request ?? payload.issue;
        const subject = payload.pull_request ? 'pull request' : payload.issue ? 'issue' : 'repository event';
        const verb = event.action ?? event.eventName.replaceAll('_', ' ');
        return {
          id: event.id,
          eventName: event.eventName,
          action: event.action,
          actor: payload.sender?.login ?? 'GitHub',
          subject,
          number: item?.number ?? null,
          title: item?.title ?? null,
          url: item?.html_url ?? null,
          reviewState: payload.review?.state ?? null,
          verb,
          repository: event.repository?.fullName ?? payload.repository?.full_name ?? 'Unknown repository',
          receivedAt: event.receivedAt,
          processed: Boolean(event.processedAt),
        };
      }),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async create(input: CreateWorkspaceDto) {
    try {
      return await this.prisma.workspace.create({ data: { name: input.name.trim(), slug: input.slug } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A workspace with this slug already exists');
      }
      throw error;
    }
  }
}
