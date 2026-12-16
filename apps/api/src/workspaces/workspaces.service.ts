import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
@Injectable()
export class WorkspacesService {
 constructor(private readonly prisma:PrismaService) {}
 findAll() {
  return this.prisma.workspace.findMany({ orderBy:{createdAt:'desc'}, include:{_count:{select:{memberships:true,repositories:true}}} });
 }
 async create(input:CreateWorkspaceDto) {
  try { return await this.prisma.workspace.create({data:{name:input.name.trim(),slug:input.slug}}); }
  catch(error) {
   if(error instanceof Prisma.PrismaClientKnownRequestError && error.code==='P2002') throw new ConflictException('A workspace with this slug already exists');
   throw error;
  }
 }
}
