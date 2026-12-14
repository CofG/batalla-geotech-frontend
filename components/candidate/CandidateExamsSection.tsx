import React from 'react';
import { VacancyExam, JobApplication, ExamApplicationMode } from '../../src/types/recruitment';
import { ClipboardList, Lock, CheckCircle2, PlayCircle, AlertCircle } from 'lucide-react';

interface CandidateExamsSectionProps {
  exams: VacancyExam[];
  examAccessMode?: ExamApplicationMode;
  existingApplication?: JobApplication;
  isCompanyMode: boolean;
  isExamsUnlocked: boolean;
  onTakeExam: (exam: VacancyExam) => void;
}

export const CandidateExamsSection: React.FC<CandidateExamsSectionProps> = ({
  exams,
  examAccessMode = 'all_first_stage',
  existingApplication,
  isCompanyMode,
  isExamsUnlocked,
  onTakeExam,
}) => {
  if (!exams || exams.length === 0) return null;

  const isAdminEnabledOnly = examAccessMode === 'admin_enabled_only';
  const visibleExams =
    isCompanyMode || !isAdminEnabledOnly
      ? exams
      : exams.filter((exam) => exam.isEnabled !== false);

  const completedCount = existingApplication
    ? visibleExams.filter((exam) =>
        existingApplication.examSubmissions?.some((s) => s.examId === exam.id)
      ).length
    : 0;

  return (
    <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 min-w-0">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2.5 min-w-0">
          <ClipboardList className="w-5 h-5 text-red-600 shrink-0" />
          <span className="break-words">Evaluaciones Técnicas / Pruebas</span>
        </h2>
        <span className="text-xs font-bold text-slate-500 shrink-0">
          {isCompanyMode
            ? `${exams.length} prueba(s) • ${isAdminEnabledOnly ? 'Modo B (Solo habilitadas)' : 'Modo A (Todas en 1.ª etapa)'}`
            : `${visibleExams.length} prueba(s) disponible(s)`}
        </span>
      </div>

      {!isCompanyMode && existingApplication && !isExamsUnlocked && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3 text-xs text-red-950 font-semibold min-w-0">
          <Lock className="w-4 h-4 text-[#D60000] shrink-0" />
          <span className="break-words min-w-0 leading-relaxed">
            Evaluaciones bloqueadas: tu postulación ha finalizado con estado <strong>Descartado</strong> y ya no puedes rendir nuevas pruebas.
          </span>
        </div>
      )}

      {!isCompanyMode &&
        existingApplication &&
        isExamsUnlocked &&
        !isAdminEnabledOnly &&
        visibleExams.length > 0 && (
          <div
            className={`rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold border min-w-0 ${
              completedCount >= visibleExams.length
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {completedCount >= visibleExams.length ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-[#D60000] shrink-0" />
              )}
              <span className="break-words min-w-0">
                {completedCount >= visibleExams.length
                  ? 'Has completado todas las evaluaciones activas de esta convocatoria.'
                  : 'Debes completar todas las evaluaciones activas desde esta primera etapa.'}
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-lg bg-white border border-current/20 text-[11px] font-extrabold shrink-0">
              {completedCount} / {visibleExams.length} completada(s)
            </span>
          </div>
        )}

      {!isCompanyMode && isAdminEnabledOnly && visibleExams.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center gap-2.5 text-xs text-slate-600 font-semibold min-w-0">
          <Lock className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="break-words min-w-0">
            Por el momento no hay evaluaciones habilitadas por RR. HH. Se mostrarán aquí cuando el equipo las habilite.
          </span>
        </div>
      ) : (
        <div className="space-y-4 min-w-0">
          {visibleExams.map((exam) => {
            const maxPts = exam.questions.reduce((acc, q) => acc + q.points, 0);
            const submission = existingApplication?.examSubmissions?.find((s) => s.examId === exam.id);
            const isExamEnabled = exam.isEnabled !== false;

            return (
              <div
                key={exam.id}
                className={`p-4 sm:p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0 ${
                  submission
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : isExamsUnlocked && !isCompanyMode
                    ? 'bg-white border-red-200 shadow-xs'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900 break-words">{exam.title}</h3>
                    {isCompanyMode && isAdminEnabledOnly && (
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          isExamEnabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isExamEnabled ? 'Habilitada' : 'Oculta o pendiente'}
                      </span>
                    )}
                  </div>
                  {exam.description && <p className="text-xs text-slate-600 break-words">{exam.description}</p>}
                  <div className="text-[11px] text-slate-500 font-semibold">
                    {exam.questions.length} pregunta(s)
                    {isCompanyMode && ` • Puntaje máximo: ${maxPts} pts`}
                  </div>
                </div>

                <div className="shrink-0 self-start sm:self-center">
                  {isCompanyMode ? (
                    <span className="inline-block px-3 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold">
                      Vista previa ({maxPts} pts)
                    </span>
                  ) : !existingApplication ? (
                    <span className="px-3 py-1.5 rounded-lg bg-slate-200/80 text-slate-600 text-[11px] font-bold inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>Postula para participar</span>
                    </span>
                  ) : submission ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-600 text-white">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {submission.autoSubmittedByWarnings
                          ? 'Evaluación enviada (cierre automático)'
                          : 'Evaluación enviada'}
                      </span>
                    </span>
                  ) : isExamsUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onTakeExam(exam)}
                      className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                    >
                      <PlayCircle className="w-4 h-4 shrink-0" />
                      <span>Rendir Prueba</span>
                    </button>
                  ) : (
                    <span className="px-3 py-1.5 rounded-xl bg-slate-200 text-slate-600 text-[11px] font-bold inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>Bloqueada</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
