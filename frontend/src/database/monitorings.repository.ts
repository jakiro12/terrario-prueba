
import { db } from './db';
import type {
  Monitoring,
  MonitoringDraftInput,
} from '../types/monitoring';

function now(): string {
  return new Date().toISOString();
}

function validateDraft(monitoring: Monitoring): void {
  if (!monitoring.parcelId) {
    throw new Error('Debés seleccionar un lote.');
  }

  if (!monitoring.pest) {
    throw new Error('Debés seleccionar una plaga.');
  }

  if (
    !Number.isInteger(monitoring.count) ||
    monitoring.count === undefined ||
    monitoring.count < 0 ||
    monitoring.count > 50
  ) {
    throw new Error('El conteo debe ser un número entero entre 0 y 50.');
  }
}

export const monitoringsRepository = {
  async createDraft(parcelId?: string): Promise<Monitoring> {
    const timestamp = now();

    const monitoring: Monitoring = {
      id: crypto.randomUUID(),
      parcelId,
      status: 'draft',
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    await db.monitorings.add(monitoring);

    return monitoring;
  },

  async getById(id: string): Promise<Monitoring | undefined> {
    return db.monitorings.get(id);
  },

  async getAll(): Promise<Monitoring[]> {
    return db.monitorings
      .orderBy('createdAt')
      .reverse()
      .toArray();
  },

  async getDrafts(): Promise<Monitoring[]> {
    return db.monitorings
      .where('status')
      .equals('draft')
      .reverse()
      .sortBy('updatedAt');
  },

  async getPending(): Promise<Monitoring[]> {
    return db.monitorings
      .where('status')
      .equals('pending')
      .toArray();
  },

  async updateDraft(
    id: string,
    changes: MonitoringDraftInput,
  ): Promise<void> {
    const monitoring = await db.monitorings.get(id);

    if (!monitoring) {
      throw new Error('El borrador no existe.');
    }

    if (monitoring.status !== 'draft') {
      throw new Error('Este monitoreo ya no es un borrador.');
    }

    await db.monitorings.update(id, {
      ...changes,
      updatedAt: now(),
    });
  },

  async finalizeDraft(id: string): Promise<Monitoring> {
    const monitoring = await db.monitorings.get(id);

    if (!monitoring) {
      throw new Error('El borrador no existe.');
    }

    if (monitoring.status !== 'draft') {
      throw new Error('Este monitoreo ya fue finalizado.');
    }

    validateDraft(monitoring);

    await db.monitorings.update(id, {
      status: 'pending',
      updatedAt: now(),
      syncError: undefined,
    });

    return {
      ...monitoring,
      status: 'pending',
      updatedAt: now(),
      syncError: undefined,
    };
  },

  async deleteDraft(id: string): Promise<void> {
    const monitoring = await db.monitorings.get(id);

    if (!monitoring) {
      return;
    }

    if (monitoring.status !== 'draft') {
      throw new Error('Solo se pueden eliminar borradores.');
    }

    await db.monitorings.delete(id);
  },

  async markAsSynced(id: string): Promise<void> {
    const monitoring = await db.monitorings.get(id);

    if (!monitoring || monitoring.status !== 'pending') {
      throw new Error('El monitoreo no está pendiente de sincronización.');
    }

    await db.monitorings.update(id, {
      status: 'synced',
      syncedAt: now(),
      syncError: undefined,
      updatedAt: now(),
    });
  },

  async setSyncError(id: string, error: string): Promise<void> {
    const monitoring = await db.monitorings.get(id);

    if (!monitoring || monitoring.status !== 'pending') {
      throw new Error('El monitoreo no está pendiente de sincronización.');
    }

    await db.monitorings.update(id, {
      syncError: error,
      updatedAt: now(),
    });
  },
  async getPhotosPending(): Promise<Monitoring[]> {
  const monitorings = await db.monitorings
    .where('status')
    .equals('synced')
    .toArray();

  return monitorings.filter(
    (monitoring) => monitoring.photo instanceof Blob,
  );
},

async removePhoto(id: string): Promise<void> {
  const timestamp = now();

  await db.monitorings.update(id, {
    photo: undefined,
    photoSyncError: undefined,
    photoSyncedAt: timestamp,
    updatedAt: timestamp,
  });
},

async setPhotoSyncError(id: string, error: string): Promise<void> {
  const monitoring = await db.monitorings.get(id);

  if (!monitoring || monitoring.status !== 'synced') {
    throw new Error('El monitoreo no está sincronizado.');
  }

  await db.monitorings.update(id, {
    photoSyncError: error,
    updatedAt: now(),
  });
},
};

