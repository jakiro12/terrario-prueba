
import type { Parcel, Position, ParcelGeometry } from '../types/parcel';
import type { GPSLocation } from '../types/location';

function getParcelPositions(parcel: Parcel): Position[] {
  const positions: Position[] = [];

  const rings =
    parcel.geometry.type === 'Polygon'
      ? parcel.geometry.coordinates
      : parcel.geometry.coordinates.flat();

  for (const ring of rings) {
    const isClosed =
      ring.length > 1 &&
      ring[0][0] === ring[ring.length - 1][0] &&
      ring[0][1] === ring[ring.length - 1][1];

    positions.push(...ring.slice(0, isClosed ? -1 : undefined));
  }

  return positions;
}

function translateGeometry(
  geometry: ParcelGeometry,
  deltaLongitude: number,
  deltaLatitude: number,
): ParcelGeometry {
  const translateRing = (ring: Position[]): Position[] =>
    ring.map(([longitude, latitude]) => [
      longitude + deltaLongitude,
      latitude + deltaLatitude,
    ]);

  if (geometry.type === 'Polygon') {
    return {
      type: 'Polygon',
      coordinates: geometry.coordinates.map(translateRing),
    };
  }

  return {
    type: 'MultiPolygon',
    coordinates: geometry.coordinates.map((polygon) =>
      polygon.map(translateRing),
    ),
  };
}

export function moveParcelsToLocation(
  parcels: Parcel[],
  location: GPSLocation,
): Parcel[] {
  if (parcels.length === 0) return [];

  const positions = parcels.flatMap(getParcelPositions);

  if (positions.length === 0) return parcels;

  const centerLongitude =
    positions.reduce((sum, position) => sum + position[0], 0) /
    positions.length;

  const centerLatitude =
    positions.reduce((sum, position) => sum + position[1], 0) /
    positions.length;

  const deltaLongitude = location.longitude - centerLongitude;
  const deltaLatitude = location.latitude - centerLatitude;

  return parcels.map((parcel) => ({
    ...parcel,
    geometry: translateGeometry(
      parcel.geometry,
      deltaLongitude,
      deltaLatitude,
    ),
  }));
}
