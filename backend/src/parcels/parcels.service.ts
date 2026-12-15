
import { Injectable } from '@nestjs/common';
import { db } from '../prisma/db.js';


@Injectable()
export class ParcelsService {
  async findAll() {
    return await db.orm.public.Parcel
      .orderBy((parcel:any) => parcel.id.asc())
      .all();
  }
}
