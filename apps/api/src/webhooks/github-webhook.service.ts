import {
  ConflictException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { IssueState, Prisma, PullRequestState, ReviewState } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type GithubUser = { login?: string };
type GithubRepository = { full_name?: string };
type GithubPullRequest = {
  id?: number;
  number?: number;
  title?: string;
  body?: string | null;
  state?: 'open' | 'closed';
  draft?: boolean;
  html_url?: string;
  created_at?: string;
  updated_at?: string;
  closed_at?: string | null;
  merged_at?: string | null;
  user?: GithubUser;
};
type GithubIssue = {
  id?: number;
  number?: number;
  title?: string;
  state?: 'open' | 'closed';
  html_url?: string;
  created_at?: string;
  user?: GithubUser;
  pull_request?: { url?: string };
};
type GithubReview = {
  id?: number;
  state?: string;
  submitted_at?: string | null;
  user?: GithubUser;
};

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
      | GithubRepository
      | undefined;
    const fullName = repositoryPayload?.full_name;

    const repository = fullName
      ? await this.prisma.connectedRepository.findFirst({
          where: { fullName, isActive: true },
          select: { id: true },
        })
      : null;

    let duplicate = false;
    let deliveryId = input.deliveryId;

    try {
      const delivery = await this.prisma.webhookEvent.create({
        data: {
          deliveryId: input.deliveryId,
          eventName: input.eventName,
          action: input.action,
          payload: input.payload as Prisma.InputJsonValue,
          repositoryId: repository?.id,
        },
        select: { id: true, deliveryId: true },
      });
      deliveryId = delivery.deliveryId;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        duplicate = true;
      } else {
        throw error;
      }
    }

    // Replaying a delivery is safe: projection uses stable GitHub IDs and
    // compound repository/number keys, so retries update rather than duplicate.
    if (repository) {
      await this.projectEvent(
        repository.id,
        input.eventName,
        input.payload,
      );
    }

    await this.prisma.webhookEvent.update({
      where: { deliveryId },
      data: { processedAt: new Date() },
    });

    return { accepted: true, duplicate, projected: Boolean(repository) };
  }

  private async projectEvent(
    repositoryId: string,
    eventName: string,
    payload: Record<string, unknown>,
  ) {
    if (eventName === 'pull_request') {
      await this.projectPullRequest(repositoryId, payload.pull_request);
      return;
    }

    if (eventName === 'issues') {
      await this.projectIssue(repositoryId, payload.issue);
      return;
    }

    if (eventName === 'pull_request_review') {
      await this.projectReview(repositoryId, payload);
    }
  }

  private async projectPullRequest(
    repositoryId: string,
    value: unknown,
  ) {
    const pr = value as GithubPullRequest | undefined;
    if (
      !pr ||
      typeof pr.id !== 'number' ||
      typeof pr.number !== 'number' ||
      !pr.title ||
      !pr.html_url ||
      !pr.created_at ||
      !pr.user?.login
    ) {
      return;
    }

    const state: PullRequestState =
      pr.state === 'closed'
        ? pr.merged_at
          ? PullRequestState.MERGED
          : PullRequestState.CLOSED
        : PullRequestState.OPEN;

    const data = {
      number: pr.number,
      title: pr.title,
      body: pr.body ?? null,
      state,
      authorLogin: pr.user.login,
      url: pr.html_url,
      isDraft: Boolean(pr.draft),
      createdAtGithub: new Date(pr.created_at),
      mergedAtGithub: pr.merged_at ? new Date(pr.merged_at) : null,
      closedAtGithub: pr.closed_at ? new Date(pr.closed_at) : null,
      repositoryId,
    };

    await this.prisma.pullRequest.upsert({
      where: { githubId: String(pr.id) },
      create: { githubId: String(pr.id), ...data },
      update: data,
    });
  }

  private async projectIssue(repositoryId: string, value: unknown) {
    const issue = value as GithubIssue | undefined;
    // GitHub's Issues API also emits pull requests; those are handled by
    // the pull_request event and must not be stored as ordinary issues.
    if (
      !issue ||
      issue.pull_request ||
      typeof issue.id !== 'number' ||
      typeof issue.number !== 'number' ||
      !issue.title ||
      !issue.html_url ||
      !issue.created_at ||
      !issue.user?.login
    ) {
      return;
    }

    const data = {
      number: issue.number,
      title: issue.title,
      state:
        issue.state === 'closed' ? IssueState.CLOSED : IssueState.OPEN,
      authorLogin: issue.user.login,
      url: issue.html_url,
      repositoryId,
      createdAtGithub: new Date(issue.created_at),
    };

    await this.prisma.issue.upsert({
      where: { githubId: String(issue.id) },
      create: { githubId: String(issue.id), ...data },
      update: data,
    });
  }

  private async projectReview(
    repositoryId: string,
    payload: Record<string, unknown>,
  ) {
    const review = payload.review as GithubReview | undefined;
    const pullRequest = payload.pull_request as
      | { number?: number }
      | undefined;

    if (
      !review ||
      typeof review.id !== 'number' ||
      typeof pullRequest?.number !== 'number' ||
      !review.user?.login
    ) {
      return;
    }

    const parent = await this.prisma.pullRequest.findUnique({
      where: {
        repositoryId_number: {
          repositoryId,
          number: pullRequest.number,
        },
      },
      select: { id: true },
    });
    if (!parent) return;

    const stateMap: Record<string, ReviewState> = {
      approved: ReviewState.APPROVED,
      changes_requested: ReviewState.CHANGES_REQUESTED,
      commented: ReviewState.COMMENTED,
    };
    const state = stateMap[review.state?.toLowerCase() ?? ''];
    if (!state) return;

    const data = {
      state,
      reviewerLogin: review.user.login,
      submittedAt: review.submitted_at
        ? new Date(review.submitted_at)
        : null,
      pullRequestId: parent.id,
    };

    await this.prisma.review.upsert({
      where: { githubId: String(review.id) },
      create: { githubId: String(review.id), ...data },
      update: data,
    });
  }
}
