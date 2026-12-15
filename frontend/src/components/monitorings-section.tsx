
'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Parcel } from '../types/parcel';
import type { Monitoring } from '../types/monitoring';
import { monitoringsService } from '../service/monitorings.service';
import { syncService } from '../service/sync.service';
import MonitoringForm from './monitoring-form';

interface MonitoringsSectionProps {
  parcels: Parcel[];
  initialParcelId?: string;
}

export default function MonitoringsSection({
  parcels,
  initialParcelId,
}: MonitoringsSectionProps) {
  const [drafts, setDrafts] = useState<Monitoring[]>([]);
  const [pending, setPending] = useState<Monitoring[]>([]);
  const [synced, setSynced] = useState<Monitoring[]>([]);
  const [activeDraft, setActiveDraft] = useState<Monitoring | null>(null);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [syncMessage, setSyncMessage] = useState('');

  const refresh = useCallback(async () => {
    try {
      const [draftItems, pendingItems, allItems] = await Promise.all([
        monitoringsService.getDrafts(),
        monitoringsService.getPending(),
        monitoringsService.getAll(),
      ]);

      setDrafts(draftItems);
      setPending(pendingItems);
      setSynced(allItems.filter((item) => item.status === 'synced'));
      setError('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar los monitoreos.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleNewDraft() {
    setCreating(true);
    setError('');

    try {
      const draft = await monitoringsService.createDraft(initialParcelId);

      setActiveDraft(draft);
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo crear el borrador.',
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteDraft(id: string) {
    const confirmed = window.confirm(
      '¿Querés eliminar este borrador? Esta acción no se puede deshacer.',
    );

    if (!confirmed) return;

    try {
      await monitoringsService.deleteDraft(id);
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo eliminar el borrador.',
      );
    }
  }

  const handleSync = useCallback(async () => {
    setSyncing(true);
    setError('');
    setSyncMessage('');

    try {
      const result = await syncService.syncMonitorings();

      const messages = [
        `${result.synced} de ${result.total} monitoreos sincronizados`,
        `${result.photosSynced} de ${result.photosTotal} fotografías sincronizadas`,
      ];

      if (result.failed > 0) {
        messages.push(`${result.failed} monitoreos pendientes`);
      }

      if (result.photosFailed > 0) {
        messages.push(
          `${result.photosFailed} fotografías pendientes de reintento`,
        );
      }

      setSyncMessage(
        result.total === 0 && result.photosTotal === 0
          ? 'No hay datos pendientes de sincronización.'
          : `Sincronización finalizada: ${messages.join('. ')}.`,
      );

      await refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar la sincronización.',
      );

      await refresh();
    } finally {
      setSyncing(false);
    }
  }, [refresh]);

  function getParcelName(parcelId?: string) {
    if (!parcelId) return 'Sin lote seleccionado';

    return (
      parcels.find((parcel) => parcel.id === parcelId)?.name ??
      'Lote no disponible'
    );
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString('es-AR', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  }

  useEffect(() => {
    const handleOnline = () => {
      void handleSync();
    };

    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [handleSync]);

  const pendingPhotos = [...pending, ...synced].filter(
    (monitoring) => monitoring.photo instanceof Blob,
  ).length;

  const totalPending = pending.length + pendingPhotos;

  if (activeDraft) {
    return (
      <div className="contents">
        <div className="order-2">
          <MonitoringForm
            key={activeDraft.id}
            draft={activeDraft}
            parcels={parcels}
            onClose={() => {
              setActiveDraft(null);
              void refresh();
            }}
            onFinalized={() => {
              setActiveDraft(null);
              void refresh();
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="contents">
      {/* Acción principal */}
      <section className="order-2 flex flex-col justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50 p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-blue-700">
            REGISTRO DE CAMPO
          </p>

          <h2 className="mt-1 text-xl font-bold text-slate-900">
            Nuevo monitoreo
          </h2>

          <p className="mt-2 max-w-xl text-sm text-slate-600">
            Registrá una observación de plagas en un lote.
            El monitoreo se guarda localmente y podés sincronizarlo cuando
            tengas conexión.
          </p>

          {initialParcelId && (
            <p className="mt-2 text-sm font-medium text-blue-800">
              Lote seleccionado: {getParcelName(initialParcelId)}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => void handleNewDraft()}
          disabled={creating || parcels.length === 0}
          className="shrink-0 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {creating ? 'Creando...' : '+ Crear monitoreo'}
        </button>
      </section>

      {/* Actividad */}
      <section className="order-4 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold">
              Actividad de monitoreo
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Consultá tus borradores y el estado de sincronización.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleSync()}
            disabled={syncing || loading || totalPending === 0}
            className="rounded-lg border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {syncing
              ? 'Sincronizando...'
              : `Sincronizar (${pending.length} monitoreos · ${pendingPhotos} fotos)`}
          </button>
        </div>

        {syncMessage && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {syncMessage}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">
            Cargando monitoreos...
          </p>
        ) : (
          <>
            {/* Borradores */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold text-slate-800">
                  Borradores
                </h3>

                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                  {drafts.length}
                </span>
              </div>

              {drafts.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No hay monitoreos pendientes de completar.
                </p>
              ) : (
                <div className="space-y-3">
                  {drafts.map((draft) => (
                    <div
                      key={draft.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          {draft.pest ?? 'Plaga sin seleccionar'}
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                          {getParcelName(draft.parcelId)}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Última modificación: {formatDate(draft.updatedAt)}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveDraft(draft)}
                          className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
                        >
                          Continuar
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDeleteDraft(draft.id)}
                          className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pendientes */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold text-slate-800">
                  Pendientes de sincronización
                </h3>

                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                  {pending.length}
                </span>
              </div>

              {pending.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No hay monitoreos pendientes de sincronización.
                </p>
              ) : (
                <div className="space-y-3">
                  {pending.map((monitoring) => (
                    <div
                      key={monitoring.id}
                      className="rounded-xl border border-amber-200 bg-amber-50/50 p-4"
                    >
                      <p className="font-medium text-slate-900">
                        {monitoring.pest} - {monitoring.count}
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        {getParcelName(monitoring.parcelId)}
                      </p>

                      {monitoring.photo instanceof Blob && (
                        <p className="mt-2 text-xs font-medium text-amber-700">
                          Foto adjunta ({(monitoring.photo.size / 1024).toFixed(0)} KB).
                          Se subirá después de sincronizar el monitoreo.
                        </p>
                      )}

                      <p className="mt-1 text-xs text-amber-700">
                        {monitoring.syncError
                          ? `Error: ${monitoring.syncError}`
                          : 'Esperando sincronización con el servidor.'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sincronizados */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold text-slate-800">
                  Sincronizados
                </h3>

                <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                  {synced.length}
                </span>
              </div>

              {synced.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  Todavía no hay monitoreos sincronizados.
                </p>
              ) : (
                <div className="space-y-3">
                  {synced.map((monitoring) => (
                    <div
                      key={monitoring.id}
                      className="rounded-xl border border-green-200 bg-green-50/40 p-4"
                    >
                      <p className="font-medium text-slate-900">
                        {monitoring.pest} - {monitoring.count}
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        {getParcelName(monitoring.parcelId)}
                      </p>

                      <p className="mt-1 text-xs text-green-700">
                        Sincronizado: {formatDate(monitoring.syncedAt ?? monitoring.updatedAt)}
                      </p>

                      {monitoring.photo instanceof Blob ? (
                        <p className="mt-2 text-xs font-medium text-amber-700">
                          {monitoring.photoSyncError
                            ? `Error al subir fotografía: ${monitoring.photoSyncError}`
                            : 'Fotografía pendiente de sincronización.'}
                        </p>
                      ) : monitoring.photoSyncedAt ? (
                        <p className="mt-2 text-xs font-medium text-green-700">
                          Fotografía sincronizada: {formatDate(monitoring.photoSyncedAt)}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
