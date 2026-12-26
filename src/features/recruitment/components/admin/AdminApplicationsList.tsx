import React, { useEffect, useState } from 'react';
import { JobApplication, Vacancy, ExamSubmission, DocumentReviewStatus } from '@/types/recruitment';
import { BRAND_ASSETS, COMPANY_NAME_ENV } from '@/features/recruitment/data/initialData';
import { ApplicationDetailModal } from '@/features/recruitment/components/admin/applications/ApplicationDetailModal';
import { PaginationBar } from '@/features/recruitment/components/admin/PaginationBar';
import {
  Search, FileText, Clock, Award, Phone, Mail, MapPin, Eye, Pencil,
  Lock, Unlock, Trash2, ClipboardList, ChevronLeft, ChevronRight,
} from 'lucide-react';

interface AdminApplicationsListProps {
  applications: JobApplication[];
  vacancies: Vacancy[];
  selectedVacancyId: string;
  onSelectVacancy: (id: string) => void;
  onUpdateStatus: (appId: string, status: JobApplication['status']) => void;
  onUpdateStage?: (appId: string, stageIndex: number) => void;
  onEditVacancy: () => void;
  onToggleVacancyStatus: (vacancyId: string) => void;
  onDeleteVacancy: (vacancyId: string) => void;
  onPreviewVacancy?: () => void;
  onManageExams?: () => void;
  onUpdateExamSubmission?: (appId: string, updatedSubmission: ExamSubmission) => void;
  onReviewDocument?: (
    appId: string,
    documentId: string,
    status: DocumentReviewStatus,
    comentarioRechazo?: string
  ) => void;
}

const STATUS_TABS = ['todos', 'Postulado', 'En Revisión', 'Preseleccionado', 'Entrevistado', 'Contratado', 'Descartado'] as const;

export const AdminApplicationsList: React.FC<AdminApplicationsListProps> = ({
  applications,
  vacancies,
  selectedVacancyId,
  onSelectVacancy,
  onUpdateStatus,
  onUpdateStage,
  onEditVacancy,
  onToggleVacancyStatus,
  onDeleteVacancy,
  onPreviewVacancy,
  onManageExams,
  onUpdateExamSubmission,
  onReviewDocument,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [confirmDeleteVacancy, setConfirmDeleteVacancy] = useState(false);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, selectedVacancyId]);

  const selectedAppDetail = selectedAppId ? applications.find((a) => a.id === selectedAppId) || null : null;
  const activeVacancy = vacancies.find((v) => v.id === selectedVacancyId) || vacancies[0];
  const vacancyApps = activeVacancy ? applications.filter((a) => a.vacancyId === activeVacancy.id) : applications;

  const filteredApps = vacancyApps.filter((app) => {
    const matchesStatus = statusFilter === 'todos' || app.status === statusFilter;
    const term = searchTerm.toLowerCase();
    return (
      matchesStatus &&
      (app.candidateProfile.firstName.toLowerCase().includes(term) ||
        app.candidateProfile.lastName.toLowerCase().includes(term) ||
        app.candidateProfile.email.toLowerCase().includes(term))
    );
  });
  const totalPages = Math.max(1, Math.ceil(filteredApps.length / pageSize));
  const paginatedApps = filteredApps.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const statusCounts: Record<string, number> = { todos: vacancyApps.length };
  STATUS_TABS.slice(1).forEach((st) => {
    statusCounts[st] = vacancyApps.filter((a) => a.status === st).length;
  });

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-6 sm:my-8 space-y-6 sm:space-y-7 min-w-0">
      <div className="bg-white text-slate-900 p-5 sm:p-7 rounded-2xl shadow-sm border border-slate-200 space-y-5 min-w-0">
        <div className="flex items-start gap-4 min-w-0">
          <img src={BRAND_ASSETS.isotipo} alt={COMPANY_NAME_ENV} className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-red-50 text-[#D60000] border border-red-200 text-[10px] font-bold uppercase tracking-wider">Panel de Evaluación</span>
              {activeVacancy && (
                <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${activeVacancy.status === 'cerrada' ? 'bg-slate-200 text-slate-700 border-slate-300' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                  {activeVacancy.status === 'cerrada' ? 'Cerrada' : 'Activa'}
                </span>
              )}
              <span className="text-xs text-slate-500 font-medium">Líder TI / Reclutador</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-bold text-slate-900 break-words">Gestión de Postulantes & Medición Técnica</h1>
            <p className="text-xs text-slate-600 break-words">
              {activeVacancy ? <>Visualiza a los candidatos evaluados para la posición: <strong className="text-[#D60000]">{activeVacancy.title}</strong></> : 'No hay convocatorias registradas actualmente.'}
            </p>
          </div>
        </div>

        {/* Fluid Vacancy Selector & Action Buttons */}
        <div className="flex flex-wrap items-stretch sm:items-end gap-3 sm:gap-3.5 pt-4 border-t border-slate-100 min-w-0">
          {vacancies.length > 0 && (
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 w-full lg:w-auto lg:min-w-[250px] lg:max-w-xs min-w-0 shrink-0">
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-1.5">Seleccionar Convocatoria</label>
              <select
                value={selectedVacancyId}
                onChange={(e) => { setConfirmDeleteVacancy(false); onSelectVacancy(e.target.value); }}
                className="w-full min-w-0 truncate bg-white text-slate-900 font-semibold text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                {vacancies.map((v) => <option key={v.id} value={v.id}>{v.status === 'cerrada' ? `[Cerrada] ${v.title}` : v.title}</option>)}
              </select>
            </div>
          )}

          {activeVacancy && (
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto min-w-0">
              {onPreviewVacancy && (
                <button type="button" onClick={onPreviewVacancy} className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0">
                  <Eye className="w-4 h-4 text-[#D60000] shrink-0" /><span>Vista Previa</span>
                </button>
              )}
              {onManageExams && (
                <button type="button" onClick={onManageExams} className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0">
                  <ClipboardList className="w-4 h-4 text-[#D60000] shrink-0" /><span>Pruebas ({activeVacancy.exams?.length || 0})</span>
                </button>
              )}
              <button type="button" onClick={onEditVacancy} className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#D60000] hover:bg-red-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm whitespace-nowrap shrink-0">
                <Pencil className="w-4 h-4 shrink-0" /><span>Editar Convocatoria</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleVacancyStatus(activeVacancy.id)}
                className={`px-3.5 sm:px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
                  activeVacancy.status === 'cerrada' ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600' : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                }`}
              >
                {activeVacancy.status === 'cerrada' ? <Unlock className="w-4 h-4 shrink-0" /> : <Lock className="w-4 h-4 shrink-0" />}
                <span>{activeVacancy.status === 'cerrada' ? 'Reabrir Convocatoria' : 'Cerrar Convocatoria'}</span>
              </button>
              <button type="button" onClick={() => setConfirmDeleteVacancy(true)} className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-white hover:bg-red-50 text-red-700 border border-red-200 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0">
                <Trash2 className="w-4 h-4 shrink-0" /><span>Eliminar Convocatoria</span>
              </button>
            </div>
          )}
        </div>

        {activeVacancy && confirmDeleteVacancy && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs min-w-0">
            <span className="text-red-900 font-semibold break-words min-w-0">
              {vacancyApps.length > 0 ? `La convocatoria "${activeVacancy.title}" tiene ${vacancyApps.length} postulación(es). ¿Confirmas eliminarla junto con sus postulaciones?` : `¿Confirmas eliminar la convocatoria "${activeVacancy.title}"?`}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => setConfirmDeleteVacancy(false)} className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold cursor-pointer">Cancelar</button>
              <button type="button" onClick={() => { setConfirmDeleteVacancy(false); onDeleteVacancy(activeVacancy.id); }} className="px-3 py-1.5 rounded-lg bg-[#D60000] hover:bg-red-700 text-white font-bold cursor-pointer">Sí, eliminar</button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row gap-4 lg:items-center justify-between min-w-0">
        <div className="relative w-full lg:w-72 shrink-0 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Buscar por candidato o correo..." className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-red-500 focus:bg-white" />
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto min-w-0">
          {STATUS_TABS.map((st) => (
            <button key={st} type="button" onClick={() => setStatusFilter(st)} className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${statusFilter === st ? 'bg-[#D60000] text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              <span>{st === 'todos' ? 'Todos' : st}</span>
              <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${statusFilter === st ? 'bg-white/20 text-white' : 'bg-white text-slate-500'}`}>{statusCounts[st] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {filteredApps.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 sm:p-14 text-center border border-slate-200 shadow-sm min-w-0">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No hay postulaciones registradas</h3>
          <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto">Aún no se han registrado postulantes para esta vacante o con el filtro seleccionado.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6 min-w-0">
          {paginatedApps.map((app) => {
            const totalStages = Math.max(1, activeVacancy?.selectionProcess?.length || 1);
            const currentStage = Math.min(app.currentStageIndex ?? 0, totalStages - 1);
            const stageLabel = activeVacancy?.selectionProcess?.[currentStage] || `Etapa ${currentStage + 1}`;
            return (
              <div key={app.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-5 sm:p-6 space-y-4 sm:space-y-5 flex flex-col justify-between min-w-0">
                <div className="space-y-3 min-w-0">
                  <div className="flex items-start justify-between gap-3 min-w-0">
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-base font-bold text-slate-900 leading-tight break-words">{app.candidateProfile.firstName} {app.candidateProfile.lastName}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5 min-w-0"><Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" /><span className="truncate">{app.candidateProfile.email}</span></p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black bg-amber-500/10 text-amber-700 border border-amber-500/30 shrink-0 whitespace-nowrap"><Award className="w-3.5 h-3.5 text-amber-600 shrink-0" /><span>{app.matchScorePercentage}% Match</span></span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600 pt-2.5 border-t border-slate-100 min-w-0">
                    <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" /><span>{app.candidateProfile.phone}</span></span>
                    <span className="text-slate-300">•</span>
                    <span className="flex items-center gap-1.5 min-w-0"><MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /><span className="truncate">{app.candidateProfile.cityResidence}</span></span>
                  </div>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-3 min-w-0">
                  <div className="flex flex-wrap justify-between items-center gap-2.5 text-xs">
                    <span className="text-slate-500 font-medium">Estado actual:</span>
                    <select value={app.status} onChange={(e) => onUpdateStatus(app.id, e.target.value as JobApplication['status'])} className="bg-white border border-slate-300 text-xs font-bold px-2.5 py-1.5 rounded-lg text-slate-800 focus:ring-2 focus:ring-red-500 max-w-full">
                      {STATUS_TABS.slice(1).map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-2 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-emerald-700 truncate">Etapa {currentStage + 1}/{totalStages} completada</span>
                      {onUpdateStage && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button type="button" disabled={currentStage <= 0} onClick={() => onUpdateStage(app.id, currentStage - 1)} className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed" title="Retroceder etapa"><ChevronLeft className="w-3.5 h-3.5" /></button>
                          <button type="button" disabled={currentStage >= totalStages - 1} onClick={() => onUpdateStage(app.id, currentStage + 1)} className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed" title="Avanzar etapa"><span>Avanzar</span><ChevronRight className="w-3 h-3" /></button>
                        </div>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate" title={stageLabel}>{stageLabel}</div>
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1.5"><Clock className="w-3 h-3 shrink-0" /><span>Postulado el: {new Date(app.submittedAt).toLocaleDateString()}</span></div>
                </div>

                <div className="space-y-2 min-w-0">
                  <div className="text-[10px] uppercase font-extrabold tracking-wider text-slate-400">Evaluación de Filtros (0 - 5):</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs min-w-0">
                    {app.answers.slice(0, 4).map((ans, idx) => (
                      <div key={idx} className="bg-slate-100/80 px-2.5 py-1.5 rounded-lg flex justify-between items-center gap-2 text-[11px] min-w-0">
                        <span className="text-slate-700 truncate min-w-0" title={ans.skillName}>{ans.skillName}</span>
                        <span className="font-bold text-amber-700 bg-amber-200/60 px-1.5 py-0.5 rounded text-[10px] shrink-0">{ans.score}/5</span>
                      </div>
                    ))}
                  </div>
                </div>

                {app.examSubmissions && app.examSubmissions.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 min-w-0">
                    <div className="text-[10px] uppercase font-extrabold tracking-wider text-slate-400 flex items-center gap-1.5"><ClipboardList className="w-3 h-3 text-slate-400 shrink-0" /><span>Pruebas Dinámicas:</span></div>
                    <div className="space-y-1.5 min-w-0">
                      {app.examSubmissions.map((sub) => (
                        <div key={sub.examId} className="bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-lg flex items-center justify-between gap-2 text-[11px] min-w-0">
                          <div className="min-w-0 flex items-center gap-1.5 flex-1">
                            <span className="text-slate-700 font-semibold truncate min-w-0" title={sub.examTitle}>{sub.examTitle}</span>
                            {((sub.warningsCount ?? 0) > 0 || sub.autoSubmittedByWarnings) && (
                              <span className="px-1.5 py-0.5 rounded bg-red-50 text-[#D60000] border border-red-200 font-bold text-[10px] whitespace-nowrap shrink-0" title={sub.autoSubmittedByWarnings ? 'Cerrada automáticamente por alcanzar 3 advertencias de salida' : `Se registraron ${sub.warningsCount} salida(s) de la evaluación`}>
                                {sub.warningsCount ?? 3}/3 adv.
                              </span>
                            )}
                          </div>
                          {sub.needsManualReview ? (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px] whitespace-nowrap shrink-0">Pendiente de revisión</span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-extrabold text-[10px] whitespace-nowrap shrink-0">{sub.totalScore}/{sub.maxScore}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(app.candidateProfile.uploadedDocuments || []).some(
                  (d) => d.resubmittedAt && d.status === 'Pendiente de revisión'
                ) ? (
                  <div className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-[11px] font-bold text-[#D60000]">
                    Documento subsanado pendiente de revisión
                  </div>
                ) : (app.candidateProfile.uploadedDocuments || []).some((d) => d.status === 'Rechazado') ? (
                  <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-900">
                    Documento rechazado • Esperando subsanación
                  </div>
                ) : null}

                <button onClick={() => setSelectedAppId(app.id)} className="w-full py-2.5 px-4 bg-[#D60000] hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer">
                  <Eye className="w-4 h-4 shrink-0" /><span>Ver Detalle y Documentos</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {filteredApps.length > 0 && (
        <PaginationBar
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filteredApps.length}
          pageSizeOptions={[3, 6, 9]}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      )}

      <ApplicationDetailModal application={selectedAppDetail} activeVacancy={activeVacancy} onClose={() => setSelectedAppId(null)} onUpdateStage={onUpdateStage} onUpdateExamSubmission={onUpdateExamSubmission} onReviewDocument={onReviewDocument} />
    </div>
  );
};
