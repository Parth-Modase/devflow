import { Body, Controller, Get, Post } from '@nestjs/common';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { WorkspacesService } from './workspaces.service';
@Controller('workspaces')
export class WorkspacesController {
 constructor(private readonly workspaces:WorkspacesService) {}
 @Get() findAll() { return this.workspaces.findAll(); }
 @Post() create(@Body() input:CreateWorkspaceDto) { return this.workspaces.create(input); }
}
