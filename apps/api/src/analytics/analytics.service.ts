import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(workspaceId: string) {
    const since = new Date();
    since.setDate(since.getDate() - 7);

    const repositories = await this.prisma.connectedRepository.findMany({
      where: { workspaceId, isActive: true },
      select: { id: true },
    });
    const repositoryIds = repositories.map((repository) => repository.id);

    if (repositoryIds.length === 0) {
      return {
        openPullRequests: 0,
        awaitingReview: 0,
        mergedThisWeek: 0,
        averageTimeToMergeHours: null,
        connectedRepositories: 0,
        generatedAt: new Date().toISOString(),
      };
    }

    const [openPullRequests, mergedThisWeek, awaitingReview, mergedRecently] =
      await Promise.all([
        this.prisma.pullRequest.count({
          where: { repositoryId: { in: repositoryIds }, state: 'OPEN' },
        }),
        this.prisma.pullRequest.count({
          where: {
            repositoryId: { in: repositoryIds },
            state: 'MERGED',
            mergedAtGithub: { gte: since },
          },
        }),
        this.prisma.review.count({
          where: {
            state: 'PENDING',
            pullRequest: {
              repositoryId: { in: repositoryIds },
              state: 'OPEN',
            },
          },
        }),
        this.prisma.pullRequest.findMany({
          where: {
            repositoryId: { in: repositoryIds },
            state: 'MERGED',
            mergedAtGithub: { not: null },
          },
          select: { createdAtGithub: true, mergedAtGithub: true },
          orderBy: { mergedAtGithub: 'desc' },
          take: 100,
        }),
      ]);

    const durations = mergedRecently
      .filter((pr) => pr.mergedAtGithub !== null)
      .map(
        (pr) =>
          (pr.mergedAtGithub!.getTime() - pr.createdAtGithub.getTime()) /
          (1000 * 60 * 60),
      )
      .filter((hours) => hours >= 0);

    const averageTimeToMergeHours =
      durations.length > 0
        ? Math.round(
            (durations.reduce((total, hours) => total + hours, 0) /
              durations.length) *
              10,
          ) / 10
        : null;

    return {
      openPullRequests,
      awaitingReview,
      mergedThisWeek,
      averageTimeToMergeHours,
      connectedRepositories: repositories.length,
      generatedAt: new Date().toISOString(),
    };
  }
}
