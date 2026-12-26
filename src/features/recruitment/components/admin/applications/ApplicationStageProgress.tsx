import React from 'react';
import { JobApplication } from '@/types/recruitment';
import { CheckCircle2, Clock, ChevronLeft, ChevronRight, AlertTriangle, AlertCircle } from 'lucide-react';

interface ApplicationStageProgressProps {
  application: JobApplication;
  stages: string[];
  validationError?: string | null;
  onUpdateStage?: (appId: string, stageIndex: number) => void;
  onRequestRollback?: (prevStageIndex: number) => void;
}

export const ApplicationStageProgress: React.FC<ApplicationStageProgressProps> = ({
  application,
  stages,
  validationError,
  onUpdateStage,
  onRequestRollback,
}) => {
  if (stages.length === 0) return null;

  const isDiscarded = application.status === 'Descartado';
  const currentStage = Math.min(application.currentStageIndex ?? 0, Math.max(0, stages.length - 1));
  const completedStageLimit =
    application.status === 'Contratado' ? Math.max(0, stages.length - 1) : currentStage;
  const canRollback = Boolean(
    onRequestRollback &&
      currentStage > 0 &&
      !isDiscarded &&
      application.status !== 'Contratado' &&
      currentStage < stages.length - 1
  );

  const handleAdvance = () => {
    if (!onUpdateStage || isDiscarded) return;
    const nextStage = currentStage + 1;
    if (nextStage <= currentStage || nextStage >= stages.length) return;
    onUpdateStage(application.id, nextStage);
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] uppercase font-extrabold tracking-wider text-emerald-800">
              Progreso en Etapas del Proceso
            </span>
            {isDiscarded && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 text-[#D60000] border border-red-200 text-[10px] font-extrabold uppercase">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>Descartado</span>
              </span>
            )}
          </div>
          <span className="text-xs font-bold text-slate-900 block break-words">
            {Math.min(completedStageLimit + 1, stages.length)} de {stages.length} etapas completadas •{' '}
            {stages[currentStage]}
          </span>
        </div>

        {(onUpdateStage || canRollback) && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {canRollback && (
              <button
                type="button"
                onClick={() => onRequestRollback?.(currentStage - 1)}
                className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Retroceder etapa</span>
              </button>
            )}
            {onUpdateStage && (
              <button
                type="button"
                disabled={isDiscarded || currentStage >= stages.length - 1}
                onClick={handleAdvance}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-40 flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Avanzar Etapa</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {validationError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-950 text-xs font-semibold flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span className="leading-relaxed">{validationError}</span>
        </div>
      )}

      {/* Visual Timeline of all stages (no rollback allowed) */}
      <div className="space-y-2.5 min-w-0">
        {stages.map((stageName, idx) => {
          const isCompleted = idx <= completedStageLimit;
          const isCurrent = !isCompleted && idx === completedStageLimit + 1 && !isDiscarded;

          return (
            <div
              key={idx}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border text-xs transition-all min-w-0 ${
                isCompleted
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold'
                  : isCurrent
                  ? 'bg-amber-50 border-amber-300 text-amber-950 font-bold ring-1 ring-amber-300'
                  : 'bg-white border-slate-200 text-slate-500 font-medium'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {isCompleted ? (
                  <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </span>
                ) : isCurrent ? (
                  <span className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                  </span>
                ) : (
                  <span className="w-6 h-6 rounded-lg bg-slate-200 text-slate-600 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                )}
                <span className="break-words min-w-0">{stageName}</span>
              </div>

              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider shrink-0 self-start sm:self-center ${
                  isCompleted
                    ? 'bg-emerald-600 text-white'
                    : isCurrent
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-100 text-slate-500 border border-slate-200'
                }`}
              >
                {isCompleted ? 'Completada' : isCurrent ? 'Etapa Actual' : 'Pendiente'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
