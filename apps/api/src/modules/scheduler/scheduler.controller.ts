import { Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { SchedulerService } from './scheduler.service';

@ApiTags('admin/scheduler')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR)
@Controller('admin/scheduler')
export class SchedulerController {
  constructor(private readonly scheduler: SchedulerService) {}

  @Post('run')
  run() {
    return this.scheduler.publishDue();
  }
}
