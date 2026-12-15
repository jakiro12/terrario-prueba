
import { Controller, Get } from '@nestjs/common';
import { ParcelsService } from './parcels.service.js';


@Controller('parcels')
export class ParcelsController {
  constructor(private readonly parcelsService: ParcelsService) {}

  @Get()
  findAll() {
    return this.parcelsService.findAll();
  }
}
