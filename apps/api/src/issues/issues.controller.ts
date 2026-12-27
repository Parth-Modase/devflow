import { BadRequestException, Controller, Get, Param, Query } from '@nestjs/common';
import { IssueState } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Controller('workspaces/:workspaceId/issues')
export class IssuesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async findAll(
    @Param('workspaceId') workspaceId: string,
    @Query('state') state?: string,
    @Query('search') search?: string,
    @Query('page') pageValue = '1',
    @Query('limit') limitValue = '20',
  ) {
    const page = Number(pageValue);
    const limit = Number(limitValue);
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException('page must be positive and limit must be between 1 and 100');
    }
    if (state && !Object.values(IssueState).includes(state as IssueState)) {
      throw new BadRequestException('state must be OPEN or CLOSED');
    }

    const where = {
      repository: { workspaceId, isActive: true },
      ...(state ? { state: state as IssueState } : {}),
      ...(search?.trim() ? {
        OR: [
          { title: { contains: search.trim(), mode: 'insensitive' as const } },
          { authorLogin: { contains: search.trim(), mode: 'insensitive' as const } },
          { repository: { fullName: { contains: search.trim(), mode: 'insensitive' as const } } },
        ],
      } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.issue.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { number: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true, githubId: true, number: true, title: true, state: true,
          authorLogin: true, url: true, createdAtGithub: true, updatedAt: true,
          repository: { select: { id: true, fullName: true } },
        },
      }),
      this.prisma.issue.count({ where }),
    ]);

    return {
      data: items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
