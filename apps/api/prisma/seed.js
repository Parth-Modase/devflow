const path = require('node:path');
const { PrismaClient } = require('@prisma/client');

// Prisma CLI loads .env automatically; this script runs directly with Node.
// Load the repository-root .env for local use while allowing CI-provided env vars.
try {
  process.loadEnvFile(path.resolve(__dirname, '../../../.env'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const prisma = new PrismaClient();
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

async function main() {
  const workspace = await prisma.workspace.upsert({
    where: { slug: 'demo-engineering' },
    update: { name: 'Demo Engineering' },
    create: { name: 'Demo Engineering', slug: 'demo-engineering' },
  });

  const repository = await prisma.connectedRepository.upsert({
    where: { githubId: 'devflow-demo-repository' },
    update: { workspaceId: workspace.id, isActive: true },
    create: {
      githubId: 'devflow-demo-repository',
      fullName: 'demo-org/platform-api',
      name: 'platform-api',
      owner: 'demo-org',
      url: 'https://github.com/demo-org/platform-api',
      defaultBranch: 'main',
      workspaceId: workspace.id,
    },
  });

  const pullRequests = [
    { id: 'demo-pr-101', number: 101, title: 'Add webhook retry handling', author: 'alex-dev', state: 'OPEN', age: 1, draft: false },
    { id: 'demo-pr-102', number: 102, title: 'Improve workspace permissions', author: 'sarah-dev', state: 'OPEN', age: 2, draft: false },
    { id: 'demo-pr-103', number: 103, title: 'Build repository activity timeline', author: 'jordan-dev', state: 'MERGED', age: 5, draft: false },
    { id: 'demo-pr-104', number: 104, title: 'Update API error response contract', author: 'maya-dev', state: 'OPEN', age: 3, draft: true },
    { id: 'demo-pr-105', number: 105, title: 'Add pagination to issue endpoints', author: 'alex-dev', state: 'MERGED', age: 8, draft: false },
  ];

  for (const pr of pullRequests) {
    const createdAtGithub = daysAgo(pr.age);
    const mergedAtGithub = pr.state === 'MERGED' ? daysAgo(Math.max(0, pr.age - 1)) : null;
    const saved = await prisma.pullRequest.upsert({
      where: { githubId: pr.id },
      update: {
        number: pr.number, title: pr.title, authorLogin: pr.author,
        state: pr.state, isDraft: pr.draft, createdAtGithub, mergedAtGithub,
        repositoryId: repository.id, url: `https://github.com/demo-org/platform-api/pull/${pr.number}`,
      },
      create: {
        githubId: pr.id, number: pr.number, title: pr.title,
        authorLogin: pr.author, state: pr.state, isDraft: pr.draft,
        createdAtGithub, mergedAtGithub, repositoryId: repository.id,
        url: `https://github.com/demo-org/platform-api/pull/${pr.number}`,
      },
    });

    if (pr.number === 101 || pr.number === 102) {
      await prisma.review.upsert({
        where: { githubId: `demo-review-${pr.number}` },
        update: { state: 'PENDING', pullRequestId: saved.id, reviewerLogin: 'reviewer-demo' },
        create: {
          githubId: `demo-review-${pr.number}`, state: 'PENDING',
          reviewerLogin: 'reviewer-demo', pullRequestId: saved.id,
        },
      });
    }
  }

  const issues = [
    { id: 'demo-issue-201', number: 201, title: 'Document webhook setup', state: 'OPEN', author: 'maya-dev', age: 2 },
    { id: 'demo-issue-202', number: 202, title: 'Investigate slow analytics query', state: 'OPEN', author: 'alex-dev', age: 4 },
    { id: 'demo-issue-203', number: 203, title: 'Update dependency versions', state: 'CLOSED', author: 'sarah-dev', age: 7 },
  ];

  for (const issue of issues) {
    await prisma.issue.upsert({
      where: { githubId: issue.id },
      update: {
        number: issue.number, title: issue.title, state: issue.state,
        authorLogin: issue.author, repositoryId: repository.id,
        createdAtGithub: daysAgo(issue.age),
        url: `https://github.com/demo-org/platform-api/issues/${issue.number}`,
      },
      create: {
        githubId: issue.id, number: issue.number, title: issue.title,
        state: issue.state, authorLogin: issue.author,
        repositoryId: repository.id, createdAtGithub: daysAgo(issue.age),
        url: `https://github.com/demo-org/platform-api/issues/${issue.number}`,
      },
    });
  }

  console.log('Seeded demo workspace:', workspace.slug);
  console.log('Seeded demo repository:', repository.fullName);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
