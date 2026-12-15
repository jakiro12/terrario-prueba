'use client';

import dynamic from 'next/dynamic';
import type { Parcel } from '../types/parcel';
import type { GPSLocation, ParcelLocationResult } from '../types/location';

interface ParcelsMapProps {
  parcels: Parcel[];
  onSelect: (parcel: Parcel) => void;
  selectedParcelId: string | null;
  gpsLocation: GPSLocation | null;
  gpsResult: ParcelLocationResult | null;
}

const ParcelsMapView = dynamic(
  () => import('../components/parcels-map-view'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[500px] items-center justify-center rounded-xl bg-slate-100 text-slate-500">
        Cargando mapa...
      </div>
    ),
  },
);

export default function ParcelsMap({
  parcels,
  onSelect,
  selectedParcelId,
  gpsLocation,
  gpsResult,
}: ParcelsMapProps) {
  return (
    <ParcelsMapView
      parcels={parcels}
      onSelect={onSelect}
      selectedParcelId={selectedParcelId}
      gpsLocation={gpsLocation}
      gpsResult={gpsResult}
    />
  );
}