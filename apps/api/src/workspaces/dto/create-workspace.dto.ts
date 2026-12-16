import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
export class CreateWorkspaceDto {
 @IsString() @MinLength(2) @MaxLength(60)
 name!: string;
 @IsString() @MinLength(2) @MaxLength(40)
 @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message:'slug must contain lowercase letters, numbers, and hyphens' })
 slug!: string;
}
