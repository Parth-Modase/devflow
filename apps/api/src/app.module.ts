import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { RepositoriesModule } from './repositories/repositories.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, WorkspacesModule, RepositoriesModule],
  controllers: [HealthController],
})
export class AppModule {}
