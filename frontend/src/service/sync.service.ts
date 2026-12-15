
import { monitoringsService } from './monitorings.service';
import type { Monitoring } from '../types/monitoring';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

interface SyncResponse {
  received: number;
  inserted: number;
  acceptedIds: string[];
}

interface SyncResult {
  total: number;
  synced: number;
  failed: number;
  photosTotal: number;
  photosSynced: number;
  photosFailed: number;
}

let syncPromise: Promise<SyncResult> | null = null;

async function syncPhotos(): Promise<{
  total: number;
  synced: number;
  failed: number;
}> {
  const photos = await monitoringsService.getPhotosPending();

  let synced = 0;
  let failed = 0;

  for (const monitoring of photos) {
    if (!monitoring.photo) continue;

    try {
      const formData = new FormData();

      formData.append(
        'photo',
        monitoring.photo,
        `monitoring-${monitoring.id}`,
      );

      const response = await fetch(
        `${API_URL}/monitorings/${monitoring.id}/photo`,
        {
          method: 'POST',
          body: formData,
        },
      );

      if (!response.ok) {
        throw new Error(`Error al subir la foto: ${response.status}`);
      }

      await monitoringsService.removePhoto(monitoring.id);
      synced++;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Error al sincronizar la fotografía.';

      await monitoringsService.setPhotoSyncError(
        monitoring.id,
        message,
      );

      failed++;
    }
  }

  return {
    total: photos.length,
    synced,
    failed,
  };
}

async function performSync(): Promise<SyncResult> {
  const pending = await monitoringsService.getPending();

  let synced = 0;
  let failed = 0;

  if (pending.length > 0) {
    const records = pending.map((monitoring: Monitoring) => ({
      id: monitoring.id,
      parcelId: monitoring.parcelId,
      pest: monitoring.pest,
      count: monitoring.count,
      observation: monitoring.observation || null,
      createdAt: monitoring.createdAt,
      updatedAt: monitoring.updatedAt,
    }));

    try {
      const response = await fetch(`${API_URL}/monitorings/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ records }),
      });

      if (!response.ok) {
        throw new Error(`Error del servidor: ${response.status}`);
      }

      const result: SyncResponse = await response.json();
      const acceptedIds = new Set(result.acceptedIds);

      for (const monitoring of pending) {
        if (acceptedIds.has(monitoring.id)) {
          await monitoringsService.markAsSynced(monitoring.id);
          synced++;
        } else {
          await monitoringsService.setSyncError(
            monitoring.id,
            'El servidor no confirmó la recepción del monitoreo.',
          );
          failed++;
        }
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Error de sincronización';

      for (const monitoring of pending) {
        await monitoringsService.setSyncError(monitoring.id, message);
      }

      throw error;
    }
  }

  const photoResult = await syncPhotos();

  return {
    total: pending.length,
    synced,
    failed,
    photosTotal: photoResult.total,
    photosSynced: photoResult.synced,
    photosFailed: photoResult.failed,
  };
}

export const syncService = {
  syncMonitorings(): Promise<SyncResult> {
    if (!syncPromise) {
      syncPromise = performSync().finally(() => {
        syncPromise = null;
      });
    }

    return syncPromise;
  },
};
