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
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateMenuDto, ReplaceMenuItemsDto, UpdateMenuDto } from './dto/menu.dto';
import { MenusService } from './menus.service';

@ApiTags('admin/menus')
@ApiBearerAuth()
@Roles(
  UserRole.SUPER_ADMIN,
  UserRole.ADMINISTRATOR,
  UserRole.EDITOR,
  UserRole.CONTENT_MANAGER,
)
@Controller('admin/menus')
export class MenusController {
  constructor(private readonly menus: MenusService) {}

  @Get()
  list() {
    return this.menus.list();
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  create(@Body() dto: CreateMenuDto) {
    return this.menus.create(dto);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.menus.get(id);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMenuDto) {
    return this.menus.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.menus.remove(id);
  }

  @Put(':id/items')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  replaceItems(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ReplaceMenuItemsDto) {
    return this.menus.replaceItems(id, dto.items);
  }
}
