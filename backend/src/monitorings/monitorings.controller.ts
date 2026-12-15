
import {
  BadRequestException,
  Body,
  Controller,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { MonitoringsService } from './monitorings.service.js';

@Controller('monitorings')
export class MonitoringsController {
  constructor(private readonly monitoringsService: MonitoringsService) {}

  @Post('sync')
  sync(@Body() body: { records: unknown }) {
    return this.monitoringsService.sync(body.records);
  }

  @Post(':id/photo')
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: memoryStorage(),
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
      },
    }),
  )
  uploadPhoto(
    @Param('id') id: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Debés adjuntar una fotografía.');
    }

    return this.monitoringsService.uploadPhoto(id, file);
  }
}
