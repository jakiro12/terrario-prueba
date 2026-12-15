
import { parcelsRepository } from '../database/parcels.repository';
import type { Parcel } from '../types/parcel';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export const parcelsService = {
  getLocalParcels(): Promise<Parcel[]> {
    return parcelsRepository.getAll();
  },

  async syncParcels(): Promise<Parcel[]> {
    const response = await fetch(`${API_URL}/parcels`);

    if (!response.ok) {
      throw new Error(`Error al descargar los lotes: ${response.status}`);
    }

    const parcels: Parcel[] = await response.json();

    await parcelsRepository.saveMany(parcels);

    return parcels;
  },

  async getParcels(): Promise<Parcel[]> {
    const localParcels = await parcelsRepository.getAll();

    if (localParcels.length > 0) {
      return localParcels;
    }

    return this.syncParcels();
  },
};
