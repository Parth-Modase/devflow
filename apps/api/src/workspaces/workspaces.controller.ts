import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { WorkspacesService } from './workspaces.service';

@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspaces: WorkspacesService) {}

  @Get()
  findAll() { return this.workspaces.findAll(); }

  @Post()
  create(@Body() input: CreateWorkspaceDto) { return this.workspaces.create(input); }

  @Get(':workspaceId/activity')
  getActivity(
    @Param('workspaceId') workspaceId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.workspaces.getActivity(workspaceId, page, limit);
  }
}
