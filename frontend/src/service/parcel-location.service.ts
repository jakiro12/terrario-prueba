
import {
  point,
  buffer,
  booleanIntersects,
  booleanWithin,
} from '@turf/turf';
import type { Feature, Polygon, MultiPolygon } from 'geojson';

import type { Parcel } from '../types/parcel';
import type {
  GPSLocation,
  ParcelLocationResult,
} from '../types/location';

type ParcelFeature = Feature<Polygon | MultiPolygon>;

function closeRing(
  ring: number[][],
): number[][] {
  if (ring.length < 3) {
    throw new Error('El polígono contiene un anillo con menos de 3 posiciones.');
  }

  const first = ring[0];
  const last = ring[ring.length - 1];

  const isClosed =
    first[0] === last[0] &&
    first[1] === last[1];

  return isClosed ? ring : [...ring, [...first]];
}

function normalizeParcel(parcel: Parcel): ParcelFeature {
  const geometry = parcel.geometry;

  if (geometry.type === 'Polygon') {
    return {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: geometry.coordinates.map((ring) =>
          closeRing(ring),
        ),
      },
    };
  }

  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'MultiPolygon',
      coordinates: geometry.coordinates.map((polygon) =>
        polygon.map((ring) => closeRing(ring)),
      ),
    },
  };
}

export function classifyParcelLocation(
  parcels: Parcel[],
  location: GPSLocation,
): ParcelLocationResult {
  const { latitude, longitude, accuracy } = location;

  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180 ||
    !Number.isFinite(accuracy) ||
    accuracy <= 0
  ) {
    throw new Error('La ubicación GPS o su precisión no son válidas.');
  }

  const gpsPoint = point([longitude, latitude]);

  const uncertaintyArea = buffer(
    gpsPoint,
    accuracy,
    {
      units: 'meters',
      steps: 32,
    },
  );

  if (!uncertaintyArea) {
    throw new Error('No se pudo calcular el área de incertidumbre GPS.');
  }

  const candidates = parcels.filter((parcel) => {
    const parcelFeature = normalizeParcel(parcel);

    return booleanIntersects(
      uncertaintyArea,
      parcelFeature,
    );
  });

  if (candidates.length === 0) {
    return {
      status: 'outside',
      accuracy,
    };
  }

  if (candidates.length > 1) {
    return {
      status: 'ambiguous',
      candidateParcels: candidates.map((parcel) => ({
        id: parcel.id,
        name: parcel.name,
      })),
      accuracy,
    };
  }

  const parcel = candidates[0];
  const parcelFeature = normalizeParcel(parcel);

  const isCompletelyInside = booleanWithin(
    uncertaintyArea,
    parcelFeature,
  );

  if (!isCompletelyInside) {
    return {
      status: 'ambiguous',
      candidateParcels: [
        {
          id: parcel.id,
          name: parcel.name,
        },
      ],
      accuracy,
    };
  }

  return {
    status: 'inside',
    parcelId: parcel.id,
    parcelName: parcel.name,
    accuracy,
  };
}
