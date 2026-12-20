import React from 'react';
import { AlertTriangle, ArrowLeft, RefreshCw, ServerCrash } from 'lucide-react';

interface SystemFallbackViewProps {
  mode: 'not-found' | 'unavailable';
  onGoHome: () => void;
  onRetry?: () => void;
}

export const SystemFallbackView: React.FC<SystemFallbackViewProps> = ({
  mode,
  onGoHome,
  onRetry,
}) => {
  const isNotFound = mode === 'not-found';

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-[#D60000] flex items-center justify-center">
          {isNotFound ? (
            <AlertTriangle className="w-7 h-7" />
          ) : (
            <ServerCrash className="w-7 h-7" />
          )}
        </div>

        <div className="space-y-2">
          <span className="inline-flex px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-extrabold uppercase tracking-wider">
            {isNotFound ? 'Error 404' : 'Contingencia del sistema'}
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {isNotFound
              ? 'URL no encontrado en el sistema'
              : 'Sistema no disponible'}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isNotFound
              ? 'La dirección que intentaste abrir no existe o fue movida. Puedes volver al inicio del portal.'
              : 'No pudimos conectar con los servicios del sistema en este momento. Por favor, intenta nuevamente en unos segundos.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {!isNotFound && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D60000] hover:bg-red-700 text-white text-sm font-bold cursor-pointer shadow-sm"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reintentar</span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al inicio</span>
          </button>
        </div>
      </div>
    </div>
  );
};
