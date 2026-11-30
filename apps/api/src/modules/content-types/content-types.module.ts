import { Module } from '@nestjs/common';
import { BlocksModule } from '../blocks/blocks.module';
import { ContentTypesController } from './content-types.controller';
import { ContentTypesService } from './content-types.service';

@Module({
  imports: [BlocksModule],
  controllers: [ContentTypesController],
  providers: [ContentTypesService],
  exports: [ContentTypesService],
})
export class ContentTypesModule {}
