import {
  Body,
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { BlocksService } from './blocks.service';
import { CreateBlockDto, UpdateBlockDto } from './dto/block.dto';

@ApiTags('admin/blocks')
@ApiBearerAuth()
@Roles(
  UserRole.SUPER_ADMIN,
  UserRole.ADMINISTRATOR,
  UserRole.EDITOR,
  UserRole.CONTENT_MANAGER,
)
@Controller('admin/blocks')
export class BlocksController {
  constructor(private readonly blocks: BlocksService) {}

  @Post()
  create(@Body() dto: CreateBlockDto) {
    return this.blocks.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateBlockDto) {
    return this.blocks.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.blocks.remove(id);
  }
}
