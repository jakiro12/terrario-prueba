import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ParcelsModule } from './parcels/parcels.module.js';
import { MonitoringsModule } from './monitorings/monitorings.module.js';
@Module({
  imports: [ParcelsModule,MonitoringsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
