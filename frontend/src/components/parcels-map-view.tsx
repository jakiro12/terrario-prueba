'use client';

import { useEffect } from 'react';
import L from 'leaflet';
import {
  Circle,
  GeoJSON,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import type { Feature, Geometry } from 'geojson';
import type { PathOptions } from 'leaflet';
import type { Parcel } from '../types/parcel';
import type { GPSLocation, ParcelLocationResult } from '../types/location';

interface ParcelsMapViewProps {
  parcels: Parcel[];
  onSelect: (parcel: Parcel) => void;
  selectedParcelId: string | null;
  gpsLocation: GPSLocation | null;
  gpsResult: ParcelLocationResult | null;
}

const parcelColors = [
  '#2563eb',
  '#16a34a',
  '#d97706',
  '#9333ea',
  '#dc2626',
];

const gpsIcon = L.divIcon({
  className: '',
  html: `
    <div style="
      width: 18px;
      height: 18px;
      background: #2563eb;
      border: 3px solid white;
      border-radius: 50%;
      box-shadow: 0 1px 6px rgba(0,0,0,.45);
    "></div>
  `,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function MapBounds({ parcels }: { parcels: Parcel[] }) {
  const map = useMap();

  useEffect(() => {
    if (parcels.length === 0) return;

    const features = parcels.map((parcel) => ({
      type: 'Feature' as const,
      properties: {},
      geometry: parcel.geometry as Geometry,
    }));

    const bounds = L.geoJSON(features).getBounds();

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [30, 30] });
    }
  }, [map, parcels]);

  return null;
}

function GPSFocus({ location }: { location: GPSLocation | null }) {
  const map = useMap();

  useEffect(() => {
    if (!location) return;

    map.setView(
      [location.latitude, location.longitude],
      Math.max(map.getZoom(), 16),
      { animate: true },
    );
  }, [location, map]);

  return null;
}

export default function ParcelsMapView({
  parcels,
  onSelect,
  selectedParcelId,
  gpsLocation,
  gpsResult,
}: ParcelsMapViewProps) {
  const features: Feature<
    Geometry,
    { id: string; name: string; crop: string }
  >[] = parcels.map((parcel) => ({
    type: 'Feature',
    properties: {
      id: parcel.id,
      name: parcel.name,
      crop: parcel.crop,
    },
    geometry: parcel.geometry as Geometry,
  }));

  function getParcelStyle(
    parcel: Parcel,
    index: number,
  ): PathOptions {
    const isSelected = parcel.id === selectedParcelId;

    const isGPSMatch =
      gpsResult?.status === 'inside' &&
      gpsResult.parcelId === parcel.id;

    const isGPSCandidate =
      gpsResult?.status === 'ambiguous' &&
      gpsResult.candidateParcels.some(
        (candidate) => candidate.id === parcel.id,
      );

    if (isGPSMatch) {
      return {
        color: '#15803d',
        fillColor: '#22c55e',
        fillOpacity: 0.4,
        weight: 4,
      };
    }

    if (isGPSCandidate) {
      return {
        color: '#d97706',
        fillColor: '#f59e0b',
        fillOpacity: 0.35,
        weight: 4,
      };
    }

    const color = parcelColors[index % parcelColors.length];

    return {
      color,
      fillColor: color,
      fillOpacity: isSelected ? 0.45 : 0.2,
      weight: isSelected ? 4 : 2,
    };
  }

  return (
    <div className="h-[500px] w-full overflow-hidden rounded-xl border border-slate-200">
      <MapContainer
        center={[-27.2064, -61.185]}
        zoom={14}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapBounds parcels={parcels} />

        {features.map((feature, index) => {
          const parcel = parcels[index];

          return (
            <GeoJSON
              key={`${parcel.id}-${JSON.stringify(parcel.geometry.coordinates)}`}
              data={feature}
              style={getParcelStyle(parcel, index)}
              eventHandlers={{
                click: () => onSelect(parcel),
              }}
            />
          );
        })}

        {gpsLocation && (
          <>
            <Circle
              center={[
                gpsLocation.latitude,
                gpsLocation.longitude,
              ]}
              radius={gpsLocation.accuracy}
              pathOptions={{
                color: '#2563eb',
                fillColor: '#3b82f6',
                fillOpacity: 0.12,
                weight: 2,
              }}
            />

            <Marker
              position={[
                gpsLocation.latitude,
                gpsLocation.longitude,
              ]}
              icon={gpsIcon}
            >
              <Popup>
                <strong>Ubicación GPS</strong>
                <br />
                Precisión: {gpsLocation.accuracy} m
                <br />
                Latitud: {gpsLocation.latitude}
                <br />
                Longitud: {gpsLocation.longitude}
              </Popup>
            </Marker>
          </>
        )}
      </MapContainer>
    </div>
  );
}