
import { Module } from '@nestjs/common';
import { MonitoringsController } from './monitorings.controller.js';
import { MonitoringsService } from './monitorings.service.js';

@Module({
  controllers: [MonitoringsController],
  providers: [MonitoringsService],
})
export class MonitoringsModule {}
