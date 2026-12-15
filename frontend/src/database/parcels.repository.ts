
import { db } from './db';
import type { Parcel } from '../types/parcel';

export const parcelsRepository = {
  getAll(): Promise<Parcel[]> {
    return db.parcels.orderBy('id').toArray();
  },

  getById(id: string): Promise<Parcel | undefined> {
    return db.parcels.get(id);
  },

  saveMany(parcels: Parcel[]): Promise<string> {
    return db.parcels.bulkPut(parcels);
  },

  count(): Promise<number> {
    return db.parcels.count();
  },
};
