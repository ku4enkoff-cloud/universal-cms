import { Module } from '@nestjs/common';
import { PublicSeoController } from './public-seo.controller';
import { SeoController } from './seo.controller';
import { SeoService } from './seo.service';

@Module({
  controllers: [SeoController, PublicSeoController],
  providers: [SeoService],
  exports: [SeoService],
})
export class SeoModule {}
