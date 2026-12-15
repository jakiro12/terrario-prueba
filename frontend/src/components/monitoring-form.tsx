
'use client';

import { useRef, useState } from 'react';
import type { Parcel } from '../types/parcel';
import type {
  Monitoring,
  MonitoringDraftInput,
  Pest,
} from '../types/monitoring';
import { monitoringsService } from '../service/monitorings.service';

interface MonitoringFormProps {
  draft: Monitoring;
  parcels: Parcel[];
  onClose: () => void;
  onFinalized: () => void;
}

const pests: Pest[] = [
  'Chinche',
  'Isoca',
  'Trips',
  'Arañuela',
  'Pulgón',
];

export default function MonitoringForm({
  draft,
  parcels,
  onClose,
  onFinalized,
}: MonitoringFormProps) {
  const [formData, setFormData] = useState<MonitoringDraftInput>({
    parcelId: draft.parcelId,
    pest: draft.pest,
    count: draft.count,
    observation: draft.observation ?? '',
    photo: draft.photo,
  });

  const [saveStatus, setSaveStatus] = useState<
    'saved' | 'saving' | 'error'
  >('saved');

  const [saveError, setSaveError] = useState('');
  const [finalizing, setFinalizing] = useState(false);

  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  function updateField<K extends keyof MonitoringDraftInput>(
    field: K,
    value: MonitoringDraftInput[K],
  ) {
    const next = {
      ...formData,
      [field]: value,
    };

    setFormData(next);
    setSaveStatus('saving');
    setSaveError('');

    saveQueue.current = saveQueue.current
      .then(() => monitoringsService.updateDraft(draft.id, next))
      .then(() => {
        setSaveStatus('saved');
        setSaveError('');
      })
      .catch((error: unknown) => {
        setSaveStatus('error');
        setSaveError(
          error instanceof Error
            ? error.message
            : 'No se pudo guardar el borrador.',
        );
      });
  }

  async function handleClose() {
    await saveQueue.current;
    onClose();
  }

  async function handleFinalize() {
    setFinalizing(true);
    setSaveError('');

    try {
      await saveQueue.current;

      if (saveStatus === 'error') {
        throw new Error(
          'No se pudieron guardar los últimos cambios. Modificá algún campo para intentar guardar nuevamente.',
        );
      }

      await monitoringsService.finalizeDraft(draft.id);
      onFinalized();
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'No se pudo finalizar el monitoreo.',
      );
    } finally {
      setFinalizing(false);
    }
  }

  const selectedParcel = parcels.find(
    (parcel) => parcel.id === formData.parcelId,
  );

  return (
    <section className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">
            Nuevo monitoreo
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Completá los datos del relevamiento.
          </p>

          <p className="mt-2 text-xs text-slate-400">
            ID: {draft.id}
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            saveStatus === 'saved'
              ? 'bg-green-50 text-green-700'
              : saveStatus === 'saving'
                ? 'bg-blue-50 text-blue-700'
                : 'bg-red-50 text-red-700'
          }`}
        >
          {saveStatus === 'saved'
            ? 'Guardado'
            : saveStatus === 'saving'
              ? 'Guardando...'
              : 'Error al guardar'}
        </span>
      </div>

      <div className="space-y-5">
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">
            Lote
          </span>

          <select
            value={formData.parcelId ?? ''}
            onChange={(event) =>
              updateField(
                'parcelId',
                event.target.value || undefined,
              )
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">Seleccionar lote</option>

            {parcels.map((parcel) => (
              <option key={parcel.id} value={parcel.id}>
                {parcel.name} - {parcel.crop}
              </option>
            ))}
          </select>

          {selectedParcel && (
            <span className="mt-1 block text-xs text-green-700">
              Lote seleccionado: {selectedParcel.name}
            </span>
          )}
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">
            Plaga
          </span>

          <select
            value={formData.pest ?? ''}
            onChange={(event) =>
              updateField(
                'pest',
                (event.target.value || undefined) as Pest | undefined,
              )
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">Seleccionar plaga</option>

            {pests.map((pest) => (
              <option key={pest} value={pest}>
                {pest}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">
            Conteo
          </span>

          <input
            type="number"
            min="0"
            max="50"
            step="1"
            value={formData.count ?? ''}
            onChange={(event) => {
              const value = event.target.value;

              updateField(
                'count',
                value === '' ? undefined : Number(value),
              );
            }}
            placeholder="Entre 0 y 50"
            className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">
            Observación (opcional)
          </span>

          <textarea
            value={formData.observation ?? ''}
            onChange={(event) =>
              updateField('observation', event.target.value)
            }
            rows={4}
            placeholder="Agregá información adicional..."
            className="w-full resize-y rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
          />
        </label>

        <div>
          <span className="mb-2 block text-sm font-medium text-slate-700">
            Fotografía (opcional)
          </span>

          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(event) => {
              const file = event.target.files?.[0];

              if (file) {
                updateField('photo', file);
              }
            }}
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-medium file:text-blue-700 hover:file:bg-blue-100"
          />

          {formData.photo && (
            <div className="mt-2 flex items-center justify-between rounded-lg bg-slate-50 p-3">
              <span className="text-sm text-slate-600">
                Fotografía seleccionada (
                {(formData.photo.size / 1024).toFixed(1)} KB)
              </span>

              <button
                type="button"
                onClick={() => updateField('photo', undefined)}
                className="text-sm font-medium text-red-600"
              >
                Quitar
              </button>
            </div>
          )}
        </div>
      </div>

      {saveError && (
        <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {saveError}
        </div>
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={handleClose}
          disabled={finalizing}
          className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Volver a los monitoreos
        </button>

        <button
          type="button"
          onClick={handleFinalize}
          disabled={finalizing || saveStatus === 'saving'}
          className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {finalizing ? 'Finalizando...' : 'Finalizar monitoreo'}
        </button>
      </div>
    </section>
  );
}
