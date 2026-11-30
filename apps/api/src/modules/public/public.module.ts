import { Module } from '@nestjs/common';
import { PagesModule } from '../pages/pages.module';
import { SettingsModule } from '../settings/settings.module';
import { PublicController } from './public.controller';

@Module({
  imports: [PagesModule, SettingsModule],
  controllers: [PublicController],
})
export class PublicModule {}
