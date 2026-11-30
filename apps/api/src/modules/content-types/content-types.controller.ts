import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReplaceBlocksDto } from '../blocks/dto/block.dto';
import { ContentTypesService } from './content-types.service';
import {
  CreateContentTypeDto,
  CreateEntryDto,
  ListEntriesQueryDto,
  UpdateContentTypeDto,
  UpdateEntryDto,
} from './dto/content-type.dto';

@ApiTags('admin/content-types')
@ApiBearerAuth()
@Roles(
  UserRole.SUPER_ADMIN,
  UserRole.ADMINISTRATOR,
  UserRole.EDITOR,
  UserRole.CONTENT_MANAGER,
)
@Controller('admin/content-types')
export class ContentTypesController {
  constructor(private readonly service: ContentTypesService) {}

  @Get()
  listTypes() {
    return this.service.listTypes();
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR)
  createType(@Body() dto: CreateContentTypeDto) {
    return this.service.createType(dto);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR)
  updateType(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateContentTypeDto) {
    return this.service.updateType(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR)
  deleteType(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteType(id);
  }

  @Get(':key/entries')
  listEntries(@Param('key') key: string, @Query() query: ListEntriesQueryDto) {
    return this.service.listEntries(key, query);
  }

  @Post(':key/entries')
  createEntry(@Param('key') key: string, @Body() dto: CreateEntryDto) {
    return this.service.createEntry(key, dto);
  }

  @Get(':key/entries/:id')
  getEntry(@Param('key') key: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.getEntry(key, id);
  }

  @Patch(':key/entries/:id')
  updateEntry(
    @Param('key') key: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEntryDto,
  ) {
    return this.service.updateEntry(key, id, dto);
  }

  @Delete(':key/entries/:id')
  deleteEntry(@Param('key') key: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteEntry(key, id);
  }

  @Put(':key/entries/:id/blocks')
  replaceBlocks(
    @Param('key') key: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReplaceBlocksDto,
  ) {
    return this.service.replaceEntryBlocks(key, id, dto.blocks);
  }

  @Post(':key/entries/:id/publish')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  publish(
    @Param('key') key: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.publishEntry(key, id, user.id);
  }
}
