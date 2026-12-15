
export type Pest =
  | 'Chinche'
  | 'Isoca'
  | 'Trips'
  | 'Arañuela'
  | 'Pulgón';

export type MonitoringStatus =
  | 'draft'
  | 'pending'
  | 'synced';

export interface Monitoring {
  id: string;
  parcelId?: string;
  pest?: Pest;
  count?: number;
  observation?: string;
  photo?: Blob;

  status: MonitoringStatus;

  createdAt: string;
  updatedAt: string;
  syncedAt?: string;
  syncError?: string;
}

export type MonitoringDraftInput = Partial<
  Pick<
    Monitoring,
    'parcelId' | 'pest' | 'count' | 'observation' | 'photo'
  >
>;
export interface Monitoring {
  id: string;
  parcelId?: string;
  pest?: Pest;
  count?: number;
  observation?: string;
  photo?: Blob;

  status: MonitoringStatus;

  createdAt: string;
  updatedAt: string;
  syncedAt?: string;
  syncError?: string;
  photoSyncError?: string;
  photoSyncedAt?: string;
}