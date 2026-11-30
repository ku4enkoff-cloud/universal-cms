import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { UpsertGroupDto, UpsertSettingDto } from './dto/settings.dto';
import { SettingsService } from './settings.service';

@ApiTags('admin/settings')
@ApiBearerAuth()
@Controller('admin/settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.ADMINISTRATOR,
    UserRole.EDITOR,
    UserRole.CONTENT_MANAGER,
  )
  list(@Query('group') group?: string) {
    return this.settings.list(group);
  }

  @Put('group/:group')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR)
  upsertGroup(@Param('group') group: string, @Body() dto: UpsertGroupDto) {
    return this.settings.upsertGroup(group, dto.values);
  }

  @Put(':key')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR)
  upsert(@Param('key') key: string, @Body() dto: UpsertSettingDto) {
    return this.settings.upsert(key, dto.value, dto.group);
  }
}
