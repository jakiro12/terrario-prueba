
import { monitoringsRepository } from '../database/monitorings.repository';
import type { MonitoringDraftInput } from '../types/monitoring';

export const monitoringsService = {
  createDraft(parcelId?: string) {
    return monitoringsRepository.createDraft(parcelId);
  },

  getById(id: string) {
    return monitoringsRepository.getById(id);
  },

  getAll() {
    return monitoringsRepository.getAll();
  },

  getDrafts() {
    return monitoringsRepository.getDrafts();
  },

  getPending() {
    return monitoringsRepository.getPending();
  },

  updateDraft(id: string, changes: MonitoringDraftInput) {
    return monitoringsRepository.updateDraft(id, changes);
  },

  finalizeDraft(id: string) {
    return monitoringsRepository.finalizeDraft(id);
  },

  deleteDraft(id: string) {
    return monitoringsRepository.deleteDraft(id);
  },

  markAsSynced(id: string) {
    return monitoringsRepository.markAsSynced(id);
  },

  setSyncError(id: string, error: string) {
    return monitoringsRepository.setSyncError(id, error);
  },
  getPhotosPending() {
  return monitoringsRepository.getPhotosPending();
},

removePhoto(id: string) {
  return monitoringsRepository.removePhoto(id);
},

setPhotoSyncError(id: string, error: string) {
  return monitoringsRepository.setPhotoSyncError(id, error);
},
};
