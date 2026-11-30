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
import { Roles } from '../../common/decorators/roles.decorator';
import {
  CreateFormDto,
  ReplaceFieldsDto,
  UpdateFormDto,
  UpdateSubmissionDto,
} from './dto/form.dto';
import { FormsService } from './forms.service';

@ApiTags('admin/forms')
@ApiBearerAuth()
@Roles(
  UserRole.SUPER_ADMIN,
  UserRole.ADMINISTRATOR,
  UserRole.EDITOR,
  UserRole.CONTENT_MANAGER,
)
@Controller('admin/forms')
export class FormsController {
  constructor(private readonly forms: FormsService) {}

  @Get()
  list() {
    return this.forms.list();
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  create(@Body() dto: CreateFormDto) {
    return this.forms.create(dto);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.forms.get(id);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateFormDto) {
    return this.forms.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.forms.remove(id);
  }

  @Put(':id/fields')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  replaceFields(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ReplaceFieldsDto) {
    return this.forms.replaceFields(id, dto.fields);
  }

  @Get(':id/submissions')
  listSubmissions(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '20',
  ) {
    return this.forms.listSubmissions(id, Number(page) || 1, Number(pageSize) || 20);
  }

  @Patch(':id/submissions/:sid')
  updateSubmission(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('sid', ParseUUIDPipe) sid: string,
    @Body() dto: UpdateSubmissionDto,
  ) {
    return this.forms.updateSubmission(id, sid, dto.status);
  }

  @Delete(':id/submissions/:sid')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  deleteSubmission(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('sid', ParseUUIDPipe) sid: string,
  ) {
    return this.forms.deleteSubmission(id, sid);
  }
}
