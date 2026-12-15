'use client';

import { useState } from 'react';
import { classifyParcelLocation } from '../service/parcel-location.service';
import type { Parcel } from '../types/parcel';
import type {
  GPSLocation,
  ParcelLocationResult,
} from '../types/location';

interface GPSLocationProps {
  parcels: Parcel[];
  onClassify: (
    location: GPSLocation | null,
    result: ParcelLocationResult | null,
  ) => void;
}

export default function GPSLocationButton({
  parcels,
  onClassify,
}: GPSLocationProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ParcelLocationResult | null>(null);

  function getErrorMessage(error: GeolocationPositionError): string {
    switch (error.code) {
      case 1:
        return 'Permiso de ubicación denegado. Habilitá el acceso a la ubicación desde el navegador.';
      case 2:
        return 'No se pudo obtener la ubicación. Verificá que el GPS esté activado.';
      case 3:
        return 'Se agotó el tiempo de espera al obtener la ubicación. Intentá nuevamente.';
      default:
        return 'Ocurrió un error al obtener la ubicación.';
    }
  }

  function getCurrentLocation() {
    setError('');
    setResult(null);

    if (parcels.length === 0) {
      setError('Primero se deben cargar los lotes.');
      return;
    }

    if (!navigator.geolocation) {
      setError('Este navegador no admite geolocalización.');
      return;
    }

    onClassify(null, null);
    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location: GPSLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };

        try {
          const classification = classifyParcelLocation(
            parcels,
            location,
          );

          setResult(classification);
          onClassify(location, classification);
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'No se pudo clasificar la ubicación.',
          );
          onClassify(null, null);
        } finally {
          setLoading(false);
        }
      },
      (geolocationError) => {
        setError(getErrorMessage(geolocationError));
        onClassify(null, null);
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-xl font-semibold">Ubicación del dispositivo</h2>
        <p className="mt-1 text-sm text-slate-500">
          Utilizá el GPS del dispositivo para detectar el lote donde
          te encontrás.
        </p>
      </div>

      <button
        type="button"
        onClick={getCurrentLocation}
        disabled={loading || parcels.length === 0}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Obteniendo ubicación...' : 'Detectar mi ubicación'}
      </button>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          {result.status === 'inside' && (
            <>
              <p className="font-semibold text-green-700">
                Lote identificado
              </p>
              <p className="mt-1 text-slate-700">
                {result.parcelName}
              </p>
            </>
          )}

          {result.status === 'ambiguous' && (
            <>
              <p className="font-semibold text-amber-700">
                Ubicación ambigua
              </p>
              <p className="mt-1 text-slate-600">
                No se puede asignar un lote con suficiente seguridad.
              </p>
              <ul className="mt-2 list-inside list-disc text-slate-700">
                {result.candidateParcels.map((parcel) => (
                  <li key={parcel.id}>{parcel.name}</li>
                ))}
              </ul>
            </>
          )}

          {result.status === 'outside' && (
            <>
              <p className="font-semibold text-red-700">
                Fuera de los lotes
              </p>
              <p className="mt-1 text-slate-600">
                La ubicación no intersecta ningún lote disponible.
              </p>
            </>
          )}

          <p className="mt-3 text-xs text-slate-500">
            Precisión informada por el dispositivo: {result.accuracy.toFixed(1)} metros.
          </p>
        </div>
      )}
    </section>
  );
}