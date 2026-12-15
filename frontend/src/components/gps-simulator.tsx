
'use client';

import { useState } from 'react';
import { classifyParcelLocation } from '../service/parcel-location.service';
import type { Parcel } from '../types/parcel';
import type {
  GPSLocation,
  ParcelLocationResult,
} from '../types/location';

interface GPSSimulatorProps {
  parcels: Parcel[];
  onClassify: (
    location: GPSLocation | null,
    result: ParcelLocationResult | null,
  ) => void;
}

const testLocations = [
  {
    name: 'Centro La Loma 1',
    description: 'Ubicación dentro del lote',
    latitude: -27.2064,
    longitude: -61.185,
    accuracy: 10,
    expected: 'La Loma 1',
  },
  {
    name: 'Límite Loma 1 / Loma 2',
    description: 'Cerca del límite compartido',
    latitude: -27.2064,
    longitude: -61.1799,
    accuracy: 30,
    expected: 'Ambiguo',
  },
  {
    name: 'Centro Callejón',
    description: 'Ubicación dentro del lote',
    latitude: -27.206,
    longitude: -61.17,
    accuracy: 10,
    expected: 'Callejón',
  },
  {
    name: 'Callejón con GPS impreciso',
    description: 'La precisión alcanza otro lote',
    latitude: -27.206,
    longitude: -61.17,
    accuracy: 100,
    expected: 'Ambiguo',
  },
  {
    name: 'Camino',
    description: 'Ubicación fuera de los lotes',
    latitude: -27.2104,
    longitude: -61.175,
    accuracy: 10,
    expected: 'Fuera',
  },
];

export default function GPSSimulator({ parcels,onClassify }: GPSSimulatorProps) {
  const [latitude, setLatitude] = useState('-27.2064');
  const [longitude, setLongitude] = useState('-61.185');
  const [accuracy, setAccuracy] = useState('10');
  const [result, setResult] = useState<ParcelLocationResult | null>(null);
  const [error, setError] = useState('');

  function selectTestLocation(index: number) {
    const location = testLocations[index];

    setLatitude(String(location.latitude));
    setLongitude(String(location.longitude));
    setAccuracy(String(location.accuracy));
    setResult(null);
    setError('');
    onClassify(null,null)
  }

 function classifyLocation() {
  setResult(null);
  setError('');

  try {
    const location: GPSLocation = {
      latitude: Number(latitude),
      longitude: Number(longitude),
      accuracy: Number(accuracy),
    };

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
  }
}

  const statusStyles = {
    inside: 'border-green-200 bg-green-50 text-green-800',
    ambiguous: 'border-amber-200 bg-amber-50 text-amber-800',
    outside: 'border-red-200 bg-red-50 text-red-800',
  };

  const statusLabels = {
    inside: 'Lote identificado',
    ambiguous: 'Ubicación ambigua',
    outside: 'Fuera de los lotes',
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <h2 className="text-xl font-semibold">Simulador GPS</h2>
        <p className="mt-1 text-sm text-slate-500">
          Probá ubicaciones y niveles de precisión para verificar la
          asignación automática de lotes.
        </p>
      </div>

      <div className="mb-6">
        <h3 className="mb-3 text-sm font-semibold">Ubicaciones predefinidas</h3>

        <div className="grid gap-2 sm:grid-cols-2">
          {testLocations.map((location, index) => (
            <button
              key={location.name}
              type="button"
              onClick={() => selectTestLocation(index)}
              className="rounded-xl border border-slate-200 p-3 text-left transition hover:border-blue-400 hover:bg-blue-50"
            >
              <span className="block text-sm font-medium text-slate-900">
                {index + 1}. {location.name}
              </span>
              <span className="mt-1 block text-xs text-slate-500">
                {location.description}
              </span>
              <span className="mt-2 block text-xs text-blue-700">
                Resultado esperado: {location.expected}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Latitud</span>
          <input
            type="number"
            step="any"
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-medium">Longitud</span>
          <input
            type="number"
            step="any"
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-medium">
            Precisión (metros)
          </span>
          <input
            type="number"
            min="1"
            step="1"
            value={accuracy}
            onChange={(event) => setAccuracy(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
          />
        </label>
      </div>

      <button
        type="button"
        onClick={classifyLocation}
        className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
      >
        Clasificar ubicación
      </button>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div
          className={`mt-5 rounded-xl border p-4 ${statusStyles[result.status]}`}
        >
          <h3 className="font-semibold">{statusLabels[result.status]}</h3>

          <p className="mt-1 text-sm">
            Precisión GPS: {result.accuracy} metros
          </p>

          {result.status === 'inside' && (
            <p className="mt-2 text-sm">
              Lote asignado: <strong>{result.parcelName}</strong>
              {' '}({result.parcelId})
            </p>
          )}

          {result.status === 'ambiguous' && (
            <div className="mt-2 text-sm">
              <p className="mb-1">Lotes candidatos:</p>
              <ul className="list-inside list-disc">
                {result.candidateParcels.map((parcel) => (
                  <li key={parcel.id}>
                    {parcel.name} ({parcel.id})
                  </li>
                ))}
              </ul>
              <p className="mt-2">
                No se asignará automáticamente ningún lote.
              </p>
            </div>
          )}

          {result.status === 'outside' && (
            <p className="mt-2 text-sm">
              La ubicación no intersecta ningún lote disponible.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
