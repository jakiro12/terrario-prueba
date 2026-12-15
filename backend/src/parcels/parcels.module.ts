
import { Module } from '@nestjs/common';
import { ParcelsService } from './parcels.service.js';
import { ParcelsController } from './parcels.controller.js';

@Module({
  controllers: [ParcelsController],
  providers: [ParcelsService],
})
export class ParcelsModule {}
