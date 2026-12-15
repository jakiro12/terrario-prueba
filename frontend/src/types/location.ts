
export interface GPSLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export type ParcelLocationResult =
  | {
      status: 'inside';
      parcelId: string;
      parcelName: string;
      accuracy: number;
    }
  | {
      status: 'ambiguous';
      candidateParcels: Array<{
        id: string;
        name: string;
      }>;
      accuracy: number;
    }
  | {
      status: 'outside';
      accuracy: number;
    };
