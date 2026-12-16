import { Controller, Get, Param } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
@Controller('workspaces/:workspaceId/repositories')
export class RepositoriesController {
 constructor(private readonly prisma:PrismaService) {}
 @Get() findAll(@Param('workspaceId') workspaceId:string) {
  return this.prisma.connectedRepository.findMany({
   where:{workspaceId,isActive:true}, orderBy:{fullName:'asc'},
   select:{id:true,githubId:true,fullName:true,name:true,owner:true,url:true,defaultBranch:true,createdAt:true}
  });
 }
}
