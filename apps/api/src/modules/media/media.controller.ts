import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { memoryStorage } from 'multer';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  CreateFolderDto,
  ListMediaQueryDto,
  UpdateFolderDto,
  UpdateMediaDto,
} from './dto/media.dto';
import { MediaService } from './media.service';

@ApiTags('admin/media')
@ApiBearerAuth()
@Roles(
  UserRole.SUPER_ADMIN,
  UserRole.ADMINISTRATOR,
  UserRole.EDITOR,
  UserRole.CONTENT_MANAGER,
)
@Controller('admin/media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Get()
  list(@Query() query: ListMediaQueryDto) {
    return this.media.list(query);
  }

  @Post()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        folderId: { type: 'string' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 15 * 1024 * 1024 },
    }),
  )
  upload(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthUser,
    @Body('folderId') folderId?: string,
  ) {
    return this.media.upload(file, user.id, folderId);
  }

  @Get('folders')
  listFolders() {
    return this.media.listFolders();
  }

  @Post('folders')
  createFolder(@Body() dto: CreateFolderDto) {
    return this.media.createFolder(dto);
  }

  @Patch('folders/:id')
  updateFolder(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateFolderDto) {
    return this.media.updateFolder(id, dto);
  }

  @Delete('folders/:id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  deleteFolder(@Param('id', ParseUUIDPipe) id: string) {
    return this.media.deleteFolder(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMediaDto) {
    return this.media.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.media.remove(id);
  }
}
