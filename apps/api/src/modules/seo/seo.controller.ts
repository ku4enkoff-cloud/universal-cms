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
import { CreateRedirectDto, UpdateRedirectDto, UpsertSeoDto } from './dto/seo.dto';
import { SeoService } from './seo.service';

@ApiTags('admin/seo')
@ApiBearerAuth()
@Controller('admin')
export class SeoController {
  constructor(private readonly seo: SeoService) {}

  @Get('seo/global')
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.ADMINISTRATOR,
    UserRole.EDITOR,
    UserRole.CONTENT_MANAGER,
  )
  getGlobal() {
    return this.seo.getGlobal();
  }

  @Patch('seo/global')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  patchGlobal(@Body() dto: UpsertSeoDto) {
    return this.seo.patchGlobal(dto);
  }

  @Get('seo/:entityType/:entityId')
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.ADMINISTRATOR,
    UserRole.EDITOR,
    UserRole.CONTENT_MANAGER,
  )
  getEntity(@Param('entityType') entityType: string, @Param('entityId') entityId: string) {
    return this.seo.getEntity(entityType, entityId);
  }

  @Put('seo/:entityType/:entityId')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  upsertEntity(
    @Param('entityType') entityType: string,
    @Param('entityId') entityId: string,
    @Body() dto: UpsertSeoDto,
  ) {
    return this.seo.upsertEntity(entityType, entityId, dto);
  }

  @Get('redirects')
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.ADMINISTRATOR,
    UserRole.EDITOR,
    UserRole.CONTENT_MANAGER,
  )
  listRedirects() {
    return this.seo.listRedirects();
  }

  @Post('redirects')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  createRedirect(@Body() dto: CreateRedirectDto) {
    return this.seo.createRedirect(dto);
  }

  @Patch('redirects/:id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  updateRedirect(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRedirectDto) {
    return this.seo.updateRedirect(id, dto);
  }

  @Delete('redirects/:id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR)
  deleteRedirect(@Param('id', ParseUUIDPipe) id: string) {
    return this.seo.deleteRedirect(id);
  }

  @Post('seo/sitemap/rebuild')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMINISTRATOR, UserRole.EDITOR)
  rebuildSitemap() {
    // Sitemap is generated on the fly; endpoint acknowledges rebuild request.
    return { ok: true, mode: 'on-demand', path: '/api/v1/seo/sitemap.xml' };
  }
}
