
'use client';

import { useEffect, useMemo, useState } from 'react';
import { parcelsService } from '../service/parcels.service';
import ParcelsMap from './parcels-map';
import type { Parcel } from '../types/parcel';
import GPSSimulator from '@/components/gps-simulator';
import type { GPSLocation, ParcelLocationResult } from '@/types/location';
import GPSLocationButton from '@/components/gps-location';
import MonitoringsSection from '@/components/monitorings-section';
import { moveParcelsToLocation } from '@/service/parcel-simulation.service';
import { classifyParcelLocation } from '@/service/parcel-location.service';

export default function ParcelsClient() {
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [selectedParcel, setSelectedParcel] = useState<Parcel | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [gpsLocation, setGpsLocation] = useState<GPSLocation | null>(null);
  const [gpsResult, setGpsResult] = useState<ParcelLocationResult | null>(null);
  const [realGpsLocation, setRealGpsLocation] = useState<GPSLocation | null>(null);
  const [simulationLocation, setSimulationLocation] = useState<GPSLocation | null>(null);

  const displayedParcels = useMemo(
    () =>
      simulationLocation
        ? moveParcelsToLocation(parcels, simulationLocation)
        : parcels,
    [parcels, simulationLocation],
  );

  useEffect(() => {
    let active = true;

    parcelsService
      .getParcels()
      .then((data) => {
        if (active) setParcels(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'No se pudieron cargar los lotes.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSync() {
    setSyncing(true);
    setError('');

    try {
      const updatedParcels = await parcelsService.syncParcels();

      setParcels(updatedParcels);
      setSelectedParcel(null);

      if (simulationLocation && gpsLocation) {
        const movedParcels = moveParcelsToLocation(
          updatedParcels,
          simulationLocation,
        );

        setGpsResult(
          classifyParcelLocation(movedParcels, gpsLocation),
        );
      } else if (gpsLocation) {
        setGpsResult(
          classifyParcelLocation(updatedParcels, gpsLocation),
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron sincronizar los lotes.',
      );
    } finally {
      setSyncing(false);
    }
  }

  function handleMoveParcels() {
    if (!realGpsLocation) return;

    setSimulationLocation(realGpsLocation);
    setSelectedParcel(null);

    const movedParcels = moveParcelsToLocation(
      parcels,
      realGpsLocation,
    );

    if (gpsLocation) {
      setGpsResult(
        classifyParcelLocation(movedParcels, gpsLocation),
      );
    }
  }

  function handleRestoreParcels() {
    setSimulationLocation(null);
    setSelectedParcel(null);

    if (gpsLocation) {
      setGpsResult(
        classifyParcelLocation(parcels, gpsLocation),
      );
    }
  }

  function handleGPSClassify(
    location: GPSLocation | null,
    result: ParcelLocationResult | null,
  ) {
    setGpsLocation(location);
    setGpsResult(result);
  }

  function handleRealGPSClassify(
    location: GPSLocation | null,
    result: ParcelLocationResult | null,
  ) {
    if (!location || !result) {
      setRealGpsLocation(null);
      setGpsLocation(null);
      setGpsResult(null);
      return;
    }

    setRealGpsLocation(location);
    setGpsLocation(location);

    const resultParcels = simulationLocation
      ? displayedParcels
      : parcels;

    setGpsResult(
      resultParcels.length > 0
        ? classifyParcelLocation(resultParcels, location)
        : result,
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <h1 className="text-3xl font-bold">Terratio</h1>
          <p className="mt-2 text-slate-500">
            Monitoreo de plagas agrícolas
          </p>
        </header>

        {/* Mapa principal */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-semibold">Mapa de lotes</h2>
              <p className="mt-1 text-sm text-slate-500">
                Visualizá tu ubicación y seleccioná un lote para consultar sus datos.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => void handleSync()}
                disabled={syncing || loading}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {syncing ? 'Actualizando...' : 'Actualizar lotes'}
              </button>

              <button
                onClick={handleMoveParcels}
                disabled={!realGpsLocation || loading}
                className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Simular en mi ubicación
              </button>

              <button
                onClick={handleRestoreParcels}
                disabled={!simulationLocation}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Restaurar lotes
              </button>
            </div>
          </div>

          {simulationLocation && (
            <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              Simulación activa: los lotes están trasladados temporalmente
              a tu ubicación GPS. Los datos originales no fueron modificados.
            </p>
          )}

          {error && (
            <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {loading ? (
            <div className="flex h-[500px] items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              Cargando lotes...
            </div>
          ) : (
            <ParcelsMap
              parcels={displayedParcels}
              onSelect={setSelectedParcel}
              selectedParcelId={selectedParcel?.id ?? null}
              gpsLocation={gpsLocation}
              gpsResult={gpsResult}
            />
          )}

          {selectedParcel && (
            <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
              <h3 className="font-semibold text-blue-900">
                {selectedParcel.name}
              </h3>
              <p className="mt-1 text-sm text-blue-800">
                Cultivo: {selectedParcel.crop}
              </p>
              <p className="text-sm text-blue-800">
                ID: {selectedParcel.id}
              </p>
            </div>
          )}
        </section>

        {/* Monitoreos: por ahora incluye tanto la acción como la actividad */}
        <MonitoringsSection
          parcels={displayedParcels}
          initialParcelId={
            gpsResult?.status === 'inside'
              ? gpsResult.parcelId
              : selectedParcel?.id
          }
        />

        {/* Consulta de lotes */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-semibold">
            Lotes disponibles ({displayedParcels.length})
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            {displayedParcels.map((parcel) => (
              <button
                key={parcel.id}
                onClick={() => setSelectedParcel(parcel)}
                className={`rounded-xl border p-4 text-left transition ${
                  selectedParcel?.id === parcel.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-slate-200 hover:border-blue-300'
                }`}
              >
                <h3 className="font-semibold">{parcel.name}</h3>
                <p className="mt-1 text-sm text-slate-500">
                  {parcel.crop} · ID: {parcel.id}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Herramientas auxiliares */}
        <section className="mt-6">
          <GPSSimulator
            parcels={displayedParcels}
            onClassify={handleGPSClassify}
          />

          <GPSLocationButton
            parcels={displayedParcels}
            onClassify={handleRealGPSClassify}
          />
        </section>
      </div>
    </main>
  );
}
