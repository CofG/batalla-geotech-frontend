import React, { useState, useEffect, useRef } from 'react';
import { Vacancy, JobApplication, User, UserRole, VacancyExam, ExamSubmission } from '@/types/recruitment';
import { BRAND_ASSETS, COMPANY_NAME_ENV, DEFAULT_ABOUT_COMPANY_IMAGE } from '@/features/recruitment/data/initialData';
import { CandidateExamModal } from '@/features/recruitment/components/candidate/CandidateExamModal';
import { SelectionStagesTimeline } from '@/features/recruitment/components/candidate/SelectionStagesTimeline';
import { CandidateExamsSection } from '@/features/recruitment/components/candidate/CandidateExamsSection';
import { CandidateDocumentsSection } from '@/features/recruitment/components/candidate/CandidateDocumentsSection';
import {
  Building2, MapPin, Briefcase, CheckCircle2, ChevronRight, ChevronDown, Check, Award,
  HeartHandshake, AlertCircle, AlertTriangle, Lock, Unlock, Trash2, Eye, Undo2, ArrowLeft, Pencil,
} from 'lucide-react';

interface JobPublicViewProps {
  vacancy: Vacancy;
  activeVacancies?: Vacancy[];
  onSelectVacancy?: (vacancyId: string) => void;
  currentUser: User | null;
  currentRole: UserRole;
  existingApplication: JobApplication | undefined;
  applicantsCount?: number;
  onStartApplication: () => void;
  onOpenAuth: () => void;
  onWithdrawApplication: (applicationId: string) => void;
  onToggleVacancyStatus: (vacancyId: string) => void;
  onDeleteVacancy: (vacancyId: string) => void;
  onSubmitExam?: (applicationId: string, submission: ExamSubmission) => void;
  onResubmitDocument?: (
    appId: string,
    documentId: string,
    updatedFile: {
      fileName: string;
      fileSize: string;
      fileUrl: string;
      storageProvider?: 'local' | 'google_drive';
    }
  ) => void;
  onEditVacancy?: () => void;
  onBackToApps?: () => void;
  onBackToList?: () => void;
}

export const JobPublicView: React.FC<JobPublicViewProps> = ({
  vacancy,
  activeVacancies = [],
  onSelectVacancy,
  currentUser,
  currentRole,
  existingApplication,
  applicantsCount = 0,
  onStartApplication,
  onOpenAuth,
  onWithdrawApplication,
  onToggleVacancyStatus,
  onDeleteVacancy,
  onSubmitExam,
  onResubmitDocument,
  onEditVacancy,
  onBackToApps,
  onBackToList,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [activeExamToTake, setActiveExamToTake] = useState<VacancyExam | null>(null);
  const [aboutImageError, setAboutImageError] = useState(false);
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isSwitcherOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setIsSwitcherOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSwitcherOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSwitcherOpen]);

  const aboutImageSrc = vacancy.aboutCompanyImage || DEFAULT_ABOUT_COMPANY_IMAGE;
  useEffect(() => setAboutImageError(false), [vacancy.id, aboutImageSrc]);

  const isCompanyMode = currentRole === 'company' || currentRole === 'admin';
  const isClosed = vacancy.status === 'cerrada';
  const isDiscarded = Boolean(!isCompanyMode && existingApplication?.status === 'Descartado');
  const completedStageLimit = existingApplication
    ? existingApplication.status === 'Contratado'
      ? Math.max(0, vacancy.selectionProcess.length - 1)
      : existingApplication.currentStageIndex ?? 0
    : -1;
  const isExamsUnlocked = Boolean(
    existingApplication && existingApplication.status !== 'Descartado'
  );

  const docsToDisplay =
    vacancy.requiredDocuments && vacancy.requiredDocuments.length > 0
      ? vacancy.requiredDocuments
      : [
          { id: 'fallback-1', name: 'Currículum Vitae (CV) actualizado', isMandatory: true },
          { id: 'fallback-2', name: 'Certificados / Récord académico', isMandatory: true },
        ];

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 animate-fade-in min-w-0">
      {!isCompanyMode && (onBackToList || (activeVacancies.length > 1 && onSelectVacancy)) && (
        <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
          {onBackToList ? (
            <button
              type="button"
              onClick={onBackToList}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-red-50/60 text-slate-700 hover:text-red-700 border border-slate-200 hover:border-red-200 text-sm font-medium shadow-xs transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Volver a convocatorias</span>
            </button>
          ) : (
            <div />
          )}

          {activeVacancies.length > 1 && onSelectVacancy && (
            <div ref={switcherRef} className="relative min-w-0 max-w-full">
              <button
                type="button"
                onClick={() => setIsSwitcherOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={isSwitcherOpen}
                title={vacancy.title}
                className={`h-10 px-3.5 rounded-xl border bg-white shadow-xs transition inline-flex items-center gap-2 cursor-pointer max-w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/20 focus-visible:border-red-400 ${
                  isSwitcherOpen
                    ? 'border-red-400 ring-2 ring-red-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Briefcase className="w-4 h-4 text-[#D60000] shrink-0" aria-hidden="true" />
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0 hidden sm:inline">
                  Cambiar convocatoria:
                </span>
                <span className="text-sm font-semibold text-slate-900 truncate max-w-[180px] sm:max-w-[240px]">
                  {vacancy.title}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                    isSwitcherOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isSwitcherOpen && (
                <div
                  role="listbox"
                  aria-label="Cambiar convocatoria"
                  className="absolute right-0 top-full mt-1.5 z-50 min-w-[240px] max-w-[320px] max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                >
                  {activeVacancies.map((vac) => {
                    const isSelected = vac.id === vacancy.id;
                    return (
                      <button
                        key={vac.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        title={vac.title}
                        onClick={() => {
                          onSelectVacancy(vac.id);
                          setIsSwitcherOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition cursor-pointer ${
                          isSelected
                            ? 'bg-red-50 text-red-700 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <span className="truncate min-w-0">{vac.title}</span>
                        {isSelected && (
                          <Check className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {isDiscarded && (
        <div
          role="alert"
          className="bg-red-50 border border-red-300 border-l-4 border-l-[#D60000] rounded-2xl p-5 sm:p-6 shadow-sm flex items-start gap-4 min-w-0"
        >
          <div className="p-2.5 rounded-xl bg-[#D60000] text-white shrink-0 mt-0.5">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-[#D60000] text-white text-[10px] font-extrabold uppercase tracking-wider">
                Proceso Finalizado • Descartado
              </span>
            </div>
            <h2 className="text-sm sm:text-base font-extrabold text-red-950 break-words">
              Tu postulación ha finalizado y ya no continúa en este proceso de selección
            </h2>
            <p className="text-xs text-red-900 leading-relaxed break-words">
              Agradecemos tu participación e interés en <strong>{vacancy.companyName || COMPANY_NAME_ENV}</strong>. El avance a nuevas evaluaciones, subsanación de documentos y acciones de postulación para esta vacante ha sido cerrado.
            </p>
          </div>
        </div>
      )}

      {isCompanyMode && (
        <div className="bg-white border border-red-200 border-l-4 border-l-[#D60000] rounded-2xl p-4 sm:p-5 shadow-sm space-y-4 min-w-0">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <span className="p-2.5 rounded-xl bg-red-50 text-[#D60000] border border-red-200 shrink-0"><Eye className="w-4 h-4" /></span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-900">Modo Vista Previa (Empresa)</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${isClosed ? 'bg-slate-700 text-white' : 'bg-emerald-600 text-white'}`}>
                    {isClosed ? 'Cerrada' : 'Activa'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 break-words">Estás visualizando cómo ven los postulantes esta convocatoria. Los botones de postulación están ocultos.</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
              {onBackToApps && (
                <button type="button" onClick={onBackToApps} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" /><span>Postulaciones</span>
                </button>
              )}
              {onEditVacancy && (
                <button type="button" onClick={onEditVacancy} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#D60000] hover:bg-red-700 text-white flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap">
                  <Pencil className="w-3.5 h-3.5 shrink-0" /><span>Editar</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleVacancyStatus(vacancy.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border whitespace-nowrap ${
                  isClosed ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-700' : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                }`}
              >
                {isClosed ? <Unlock className="w-3.5 h-3.5 shrink-0" /> : <Lock className="w-3.5 h-3.5 shrink-0" />}
                <span>{isClosed ? 'Reabrir Convocatoria' : 'Cerrar Convocatoria'}</span>
              </button>
              <button type="button" onClick={() => setConfirmDelete(true)} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                <Trash2 className="w-3.5 h-3.5 shrink-0" /><span>Eliminar Convocatoria</span>
              </button>
            </div>
          </div>

          {confirmDelete && (
            <div className="bg-white border border-red-300 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs min-w-0">
              <span className="font-semibold text-red-900 break-words min-w-0">
                {applicantsCount > 0 ? `Esta convocatoria tiene ${applicantsCount} postulante(s) registrado(s). ¿Deseas eliminarla junto con sus postulaciones de prueba?` : '¿Confirmas eliminar esta convocatoria permanentemente?'}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button type="button" onClick={() => setConfirmDelete(false)} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer">Cancelar</button>
                <button type="button" onClick={() => { setConfirmDelete(false); onDeleteVacancy(vacancy.id); }} className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer">Sí, eliminar</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hero Card */}
      <div className="bg-white text-slate-900 rounded-3xl p-6 sm:p-8 lg:p-10 shadow-sm border border-slate-200 relative overflow-hidden min-w-0">
        <div className="absolute top-0 inset-x-0 h-1.5 bg-[#D60000]" />
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-red-600/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-start justify-between gap-6 lg:gap-8 min-w-0">
          <div className="space-y-4 max-w-2xl min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-xs ${isClosed ? 'bg-slate-200 text-slate-700 border border-slate-300' : 'bg-[#D60000] text-white'}`}>
                {isClosed ? 'Convocatoria Cerrada' : 'Convocatoria Abierta'}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 break-words">{vacancy.area}</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 leading-tight break-words">{vacancy.title}</h1>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs text-slate-600 font-medium min-w-0">
              <span className="flex items-center gap-2 font-bold text-slate-800">
                <img src={BRAND_ASSETS.isotipo} alt={vacancy.companyName || COMPANY_NAME_ENV} className="w-5 h-5 rounded object-contain bg-white border border-slate-200 p-0.5 shrink-0" />
                <span>{vacancy.companyName}</span>
              </span>
              <span className="text-slate-300 hidden sm:inline">•</span>
              <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-[#D60000] shrink-0" /><span>{vacancy.location}</span></span>
              <span className="text-slate-300 hidden sm:inline">•</span>
              <span className="flex items-center gap-1.5"><Briefcase className="w-4 h-4 text-[#D60000] shrink-0" /><span>{vacancy.workType} ({vacancy.contractType})</span></span>
            </div>
          </div>

          <div className="w-full md:w-auto md:max-w-xs shrink-0 bg-slate-50 p-5 sm:p-6 rounded-2xl border border-slate-200 text-center md:text-right space-y-3.5">
            {isCompanyMode ? (
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200"><Eye className="w-4 h-4 shrink-0" /><span>Vista previa de empresa</span></div>
                <p className="text-[11px] text-slate-500">Estado actual: <strong className="text-slate-900">{isClosed ? 'Cerrada (no recibe postulaciones)' : 'Activa'}</strong></p>
              </div>
            ) : existingApplication ? (
              existingApplication.status === 'Descartado' ? (
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-[#D60000] border border-red-200">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Proceso Finalizado</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Estado: <strong className="text-[#D60000]">Descartado</strong>
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Las evaluaciones y acciones de esta postulación están bloqueadas.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200"><CheckCircle2 className="w-4 h-4 shrink-0" /><span>Ya estás postulado</span></div>
                  <p className="text-[11px] text-slate-500">Estado: <strong className="text-slate-900">{existingApplication.status}</strong></p>
                  {existingApplication.status === 'Postulado' && !confirmWithdraw && (
                    <button type="button" onClick={() => setConfirmWithdraw(true)} className="w-full px-3 py-1.5 rounded-xl text-xs font-bold bg-white hover:bg-red-50 text-red-700 border border-red-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                      <Undo2 className="w-3.5 h-3.5 shrink-0" /><span>Retirar Postulación</span>
                    </button>
                  )}
                  {existingApplication.status === 'Postulado' && confirmWithdraw && (
                    <div className="bg-white border border-red-200 rounded-xl p-2.5 space-y-2 text-left shadow-xs">
                      <p className="text-[11px] text-slate-800 font-semibold">¿Seguro que deseas retirar tu postulación?</p>
                      <div className="flex items-center justify-end gap-1.5">
                        <button type="button" onClick={() => setConfirmWithdraw(false)} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer">Cancelar</button>
                        <button type="button" onClick={() => { setConfirmWithdraw(false); onWithdrawApplication(existingApplication.id); }} className="px-2.5 py-1 rounded-lg bg-[#D60000] hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer">Confirmar retiro</button>
                      </div>
                    </div>
                  )}
                </div>
              )
            ) : isClosed ? (
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700 border border-slate-300"><Lock className="w-4 h-4 shrink-0" /><span>Convocatoria Cerrada</span></div>
                <p className="text-[11px] text-slate-500">Esta oferta ya no recibe nuevas postulaciones.</p>
              </div>
            ) : (
              <>
                <button
                  onClick={() => (!currentUser ? onOpenAuth() : onStartApplication())}
                  className="w-full md:w-auto px-6 sm:px-8 py-3.5 rounded-xl font-extrabold text-sm bg-[#D60000] hover:bg-red-700 text-white shadow-md shadow-red-600/15 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.02] active:scale-95"
                >
                  <span>Postularme Ahora</span><ChevronRight className="w-5 h-5 shrink-0" />
                </button>
                <p className="text-[10px] text-slate-500">{currentUser ? 'Proceso 100% digital con evaluación técnica acelerada' : 'Se solicitará iniciar sesión / registro para completar tu postulación'}</p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 min-w-0">
        <div className="lg:col-span-2 space-y-6 sm:space-y-8 min-w-0">
          <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-5 min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2.5 border-b border-slate-100 pb-3.5"><Briefcase className="w-5 h-5 text-red-600 shrink-0" /><span>Sobre la Oferta</span></h2>
            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">{vacancy.description}</div>
          </section>

          <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-5 min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2.5 border-b border-slate-100 pb-3.5"><CheckCircle2 className="w-5 h-5 text-red-600 shrink-0" /><span>Requisitos Indispensables</span></h2>
            <ul className="space-y-3 text-sm text-slate-700 min-w-0">
              {vacancy.requirements.map((req, idx) => (
                <li key={idx} className="flex items-start gap-3 min-w-0"><span className="w-2 h-2 rounded-full bg-red-600 shrink-0 mt-2" /><span className="break-words min-w-0">{req}</span></li>
              ))}
            </ul>
          </section>

          <SelectionStagesTimeline selectionProcess={vacancy.selectionProcess} existingApplication={existingApplication} isCompanyMode={isCompanyMode} completedStageLimit={completedStageLimit} />

          {!isCompanyMode && existingApplication && (
            <CandidateDocumentsSection
              application={existingApplication}
              onResubmitDocument={onResubmitDocument}
            />
          )}

          <CandidateExamsSection exams={vacancy.exams || []} examAccessMode={vacancy.examAccessMode} existingApplication={existingApplication} isCompanyMode={isCompanyMode} isExamsUnlocked={isExamsUnlocked} onTakeExam={(exam) => { if (!isDiscarded) setActiveExamToTake(exam); }} />

          <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-5 min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2.5 border-b border-slate-100 pb-3.5"><Building2 className="w-5 h-5 text-[#D60000] shrink-0" /><span>Sobre Nosotros</span></h2>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch min-w-0">
              <div className="md:col-span-7 flex flex-col justify-center space-y-3.5 min-w-0">
                <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 max-w-full">
                  <img src={BRAND_ASSETS.isotipo} alt={vacancy.companyName || COMPANY_NAME_ENV} className="w-5 h-5 rounded object-contain shrink-0" />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 truncate">{vacancy.companyName || COMPANY_NAME_ENV}</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">{vacancy.aboutCompany}</p>
              </div>
              <div className="md:col-span-5 min-w-0">
                {!aboutImageError ? (
                  <div className="h-full min-h-[200px] sm:min-h-[220px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-xs">
                    <img src={aboutImageSrc} alt={`Operaciones en campo - ${vacancy.companyName || COMPANY_NAME_ENV}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" onError={() => setAboutImageError(true)} />
                  </div>
                ) : (
                  <div className="h-full min-h-[200px] sm:min-h-[220px] rounded-2xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center p-6 text-center space-y-2.5">
                    <img src={BRAND_ASSETS.isotipo} alt={COMPANY_NAME_ENV} className="w-10 h-10 object-contain opacity-90" />
                    <span className="text-xs font-bold text-slate-700">{vacancy.companyName || COMPANY_NAME_ENV}</span>
                    <span className="text-[11px] text-slate-500">Ingeniería Geotécnica e Infraestructura</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-5 min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2.5 border-b border-slate-100 pb-3.5"><HeartHandshake className="w-5 h-5 text-red-600 shrink-0" /><span>Nuestros Beneficios</span></h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 min-w-0">
              {vacancy.benefits.map((ben, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3.5 rounded-xl bg-red-50/50 border border-red-100 text-xs text-slate-900 font-medium min-w-0">
                  <Award className="w-4 h-4 text-red-600 shrink-0 mt-0.5" /><span className="break-words min-w-0 leading-relaxed">{ben}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6 sm:space-y-8 min-w-0 lg:self-start">
          {vacancy.measurementRequirements && vacancy.measurementRequirements.length > 0 && (
            <div className="bg-white text-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 space-y-5 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="p-2 rounded-lg bg-red-50 text-[#D60000] border border-red-100 shrink-0"><Award className="w-5 h-5" /></span>
                <h3 className="font-bold text-sm text-slate-900 break-words">Filtros de Evaluación Técnica</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">Al postularte, responderás a una escala de autoevaluación (0 a 5) sobre los siguientes conocimientos clave:</p>
              <div className="space-y-2.5 min-w-0">
                {vacancy.measurementRequirements.map((req) => (
                  <div key={req.id} className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs min-w-0">
                    <span className="font-semibold text-slate-800 break-words min-w-0">{req.skillName}</span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded bg-red-50 text-[#D60000] border border-red-200 shrink-0 whitespace-nowrap">Escala 0-5</span>
                  </div>
                ))}
              </div>
              {!isCompanyMode && !existingApplication && !isClosed && (
                <button onClick={() => (!currentUser ? onOpenAuth() : onStartApplication())} className="w-full py-3.5 rounded-xl font-bold text-xs bg-[#D60000] hover:bg-red-700 text-white shadow-sm cursor-pointer transition-colors">
                  Comenzar Postulación
                </button>
              )}
            </div>
          )}

          <div className="bg-red-50 border border-red-200 p-6 rounded-2xl space-y-3.5 text-xs text-red-950 min-w-0">
            <div className="flex items-center gap-2 font-bold text-red-900"><AlertCircle className="w-4 h-4 text-red-600 shrink-0" /><span>Documentación Requerida</span></div>
            <p className="text-red-900 leading-relaxed">Ten a la mano en formato PDF o Word los siguientes archivos:</p>
            <ul className="space-y-2.5 font-semibold text-red-950 min-w-0">
              {docsToDisplay.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 bg-white/75 px-3 py-2 rounded-lg border border-red-100 min-w-0">
                  <span className="truncate min-w-0">{doc.name}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${doc.isMandatory ? 'bg-red-600/15 text-red-700' : 'bg-slate-200/80 text-slate-600'}`}>
                    {doc.isMandatory ? 'Obligatorio' : 'Opcional'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {existingApplication && !isDiscarded && (
        <CandidateExamModal
          isOpen={Boolean(activeExamToTake)}
          exam={activeExamToTake}
          onClose={() => setActiveExamToTake(null)}
          onSubmitExam={(submission) => {
            if (onSubmitExam) onSubmitExam(existingApplication.id, submission);
          }}
        />
      )}
    </div>
  );
};
