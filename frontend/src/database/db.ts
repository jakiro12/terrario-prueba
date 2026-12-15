
import Dexie, { type EntityTable } from 'dexie';
import type { Parcel } from '../types/parcel';
import type { Monitoring } from '../types/monitoring';

export class TerratioDatabase extends Dexie {
  parcels!: EntityTable<Parcel, 'id'>;
  monitorings!: EntityTable<Monitoring, 'id'>;

  constructor() {
    super('terratio');

    this.version(1).stores({
      parcels: '&id, name, crop, version, updatedAt',
    });

    this.version(2).stores({
      parcels: '&id, name, crop, version, updatedAt',
      monitorings: '&id, status, parcelId, createdAt, updatedAt',
    });
  }
}

export const db = new TerratioDatabase();
