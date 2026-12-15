
export type Position = [number, number];

export interface PolygonGeometry {
  type: 'Polygon';
  coordinates: Position[][]; 
}

export interface MultiPolygonGeometry {
  type: 'MultiPolygon';
  coordinates: Position[][][];
}

export type ParcelGeometry = PolygonGeometry | MultiPolygonGeometry;

export interface Parcel {
  id: string;
  name: string;
  crop: string;
  geometry: ParcelGeometry;
  version: number;
  createdAt: string;
  updatedAt: string;
}
