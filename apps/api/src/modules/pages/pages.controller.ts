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
import { ReplaceBlocksDto, ReorderBlocksDto } from '../blocks/dto/block.dto';
import { BlocksService } from '../blocks/blocks.service';
import {
  CreatePageDto,
  ListPagesQueryDto,
  SchedulePageDto,
  UpdatePageDto,
} from './dto/page.dto';
import { PagesService } from './pages.service';

@ApiTags('admin/pages')
@ApiBearerAuth()
@Roles(
  UserRole.SUPER_ADMIN,
  UserRole.ADMINISTRATOR,
  UserRole.EDITOR,
  UserRole.CONTENT_MANAGER,
)
@Controller('admin/pages')
export class PagesController {
  constructor(
    private readonly pages: PagesService,
    private readonly blocks: BlocksService,
  ) {}

  @Get()
  list(@Query() query: ListPagesQueryDto) {
    return this.pages.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.pages.getById(id);
  }

  @Post()
  create(@Body() dto: CreatePageDto, @CurrentUser() user: AuthUser) {
    return this.pages.create(dto, user.id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePageDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.pages.update(id, dto, user.id);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.pages.softDelete(id);
  }

  @Post(':id/publish')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  publish(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.pages.publish(id, user.id);
  }

  @Post(':id/schedule')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  schedule(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SchedulePageDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.pages.schedule(id, dto, user.id);
  }

  @Post(':id/duplicate')
  duplicate(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.pages.duplicate(id, user.id);
  }

  @Post(':id/preview-token')
  previewToken(@Param('id', ParseUUIDPipe) id: string) {
    return this.pages.createPreviewToken(id);
  }

  @Put(':id/blocks')
  replaceBlocks(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ReplaceBlocksDto) {
    return this.blocks.replaceForEntity('PAGE', id, dto.blocks);
  }

  @Patch(':id/blocks/reorder')
  reorderBlocks(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ReorderBlocksDto) {
    return this.blocks.reorder('PAGE', id, dto.ids);
  }
}
