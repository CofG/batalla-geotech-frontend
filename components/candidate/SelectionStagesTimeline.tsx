import React from 'react';
import { JobApplication } from '../../src/types/recruitment';
import { Sparkles, CheckCircle2, Clock } from 'lucide-react';

interface SelectionStagesTimelineProps {
  selectionProcess: string[];
  existingApplication?: JobApplication;
  isCompanyMode: boolean;
  completedStageLimit: number;
}

export const SelectionStagesTimeline: React.FC<SelectionStagesTimelineProps> = ({
  selectionProcess,
  existingApplication,
  isCompanyMode,
  completedStageLimit,
}) => {
  return (
    <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 min-w-0">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2.5 min-w-0">
          <Sparkles className="w-5 h-5 text-red-600 shrink-0" />
          <span className="break-words">Etapas del Proceso de Selección</span>
        </h2>
        {existingApplication && !isCompanyMode && (
          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
            Tu avance: {Math.min(completedStageLimit + 1, selectionProcess.length)} de{' '}
            {selectionProcess.length} etapas
          </span>
        )}
      </div>

      {existingApplication && !isCompanyMode && existingApplication.status === 'Descartado' && (
        <div className="bg-slate-100 border border-slate-300 rounded-xl p-3.5 text-xs font-semibold text-slate-700 break-words">
          Tu proceso para esta convocatoria ha finalizado con estado: <strong>Descartado</strong>.
        </div>
      )}

      <div className="space-y-3.5 min-w-0">
        {selectionProcess.map((step, idx) => {
          const showProgress = Boolean(existingApplication && !isCompanyMode);
          const isCompleted = showProgress && idx <= completedStageLimit;
          const isCurrent =
            showProgress &&
            !isCompleted &&
            idx === completedStageLimit + 1 &&
            existingApplication?.status !== 'Descartado';

          return (
            <div
              key={idx}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 p-4 rounded-xl border text-xs transition-all min-w-0 ${
                isCompleted
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold shadow-xs'
                  : isCurrent
                  ? 'bg-amber-50 border-amber-300 text-amber-950 font-bold ring-1 ring-amber-300'
                  : 'bg-slate-50 border-slate-200 text-slate-600 font-medium'
              }`}
            >
              <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                {isCompleted ? (
                  <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white font-extrabold flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                ) : isCurrent ? (
                  <span className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 font-extrabold flex items-center justify-center shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                  </span>
                ) : (
                  <span
                    className={`w-6 h-6 rounded-lg font-extrabold flex items-center justify-center shrink-0 ${
                      showProgress ? 'bg-slate-200 text-slate-500' : 'bg-red-600/10 text-red-700'
                    }`}
                  >
                    {idx + 1}
                  </span>
                )}
                <span className="leading-snug break-words min-w-0">{step}</span>
              </div>

              {showProgress && (
                <span
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider shrink-0 self-start sm:self-center ${
                    isCompleted
                      ? 'bg-emerald-600 text-white'
                      : isCurrent
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {isCompleted ? 'Completado' : isCurrent ? 'En curso' : 'Pendiente'}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
