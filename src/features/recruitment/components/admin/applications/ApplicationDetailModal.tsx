import React, { useEffect, useState } from 'react';
import {
  JobApplication,
  Vacancy,
  ExamSubmission,
  DocumentReviewStatus,
  ExamQuestion,
} from '@/types/recruitment';
import { BRAND_ASSETS, COMPANY_NAME_ENV } from '@/features/recruitment/data/initialData';
import { ApplicationStageProgress } from '@/features/recruitment/components/admin/applications/ApplicationStageProgress';
import { ApplicationDocumentsReview } from '@/features/recruitment/components/admin/applications/ApplicationDocumentsReview';
import {
  calculateMiniIpipScores,
  detectPsychometricExamCategory,
  MINI_IPIP_EXAM,
  MINI_IPIP_TRAIT_GROUPS,
} from '@/features/recruitment/data/psychometricEvaluations';
import {
  X,
  ClipboardList,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Mail,
  Loader2,
  RefreshCw,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { recruitmentService } from '@/services/recruitmentService';
import { composeCandidateNames, splitCandidateNames } from '@/utils/profileValidation';

interface ApplicationDetailModalProps {
  application: JobApplication | null;
  activeVacancy?: Vacancy;
  onClose: () => void;
  onUpdateStage?: (appId: string, stageIndex: number) => void;
  onUpdateExamSubmission?: (appId: string, updatedSubmission: ExamSubmission) => void;
  onReviewDocument?: (
    appId: string,
    documentId: string,
    status: DocumentReviewStatus,
    comentarioRechazo?: string
  ) => void;
}

export const ApplicationDetailModal: React.FC<ApplicationDetailModalProps> = ({
  application,
  activeVacancy,
  onClose,
  onUpdateStage,
  onUpdateExamSubmission,
  onReviewDocument,
}) => {
  const [expandedExamIds, setExpandedExamIds] = useState<string[]>([]);
  const [stageValidationError, setStageValidationError] = useState<string | null>(null);
  const [showAdvanceAfterDocsModal, setShowAdvanceAfterDocsModal] = useState(false);
  const [pendingRollbackStage, setPendingRollbackStage] = useState<number | null>(null);

  const [isEmailComposerOpen, setIsEmailComposerOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  useEffect(() => {
    setExpandedExamIds([]);
    setStageValidationError(null);
    setShowAdvanceAfterDocsModal(false);
    setPendingRollbackStage(null);
    setIsEmailComposerOpen(false);
    setEmailSubject('');
    setEmailMessage('');
    setIsSendingEmail(false);
    setEmailSent(false);
    setEmailError(null);
  }, [application?.id]);

  if (!application) return null;

  const candidateNames = composeCandidateNames(
    splitCandidateNames(application.candidateProfile)
  );
  const candidateFullName =
    candidateNames.fullName ||
    `${application.candidateProfile.firstName} ${application.candidateProfile.lastName}`.trim();

  const openEmailComposer = () => {
    const vacancyTitle = activeVacancy?.title || 'nuestra convocatoria';
    setEmailError(null);
    if (!emailSubject.trim()) {
      setEmailSubject(`Felicitaciones: Avanzaste en el proceso - ${vacancyTitle}`);
    }
    if (!emailMessage.trim()) {
      setEmailMessage(
        `Hola ${candidateFullName},\n\nTe saludamos de ${COMPANY_NAME_ENV}. Nos alegra informarte que has sido seleccionado/a para continuar con la siguiente etapa del proceso de selección para la convocatoria "${vacancyTitle}".\n\nEn breve nos pondremos en contacto contigo para coordinar los detalles.\n\nSaludos cordiales,\nEquipo de Recursos Humanos\n${COMPANY_NAME_ENV}`
      );
    }
    setIsEmailComposerOpen(true);
  };

  const handleSendSelectionEmail = async () => {
    if (!emailSubject.trim() || !emailMessage.trim()) {
      setEmailError('Completa el asunto y el mensaje antes de enviar el correo.');
      return;
    }
    setIsSendingEmail(true);
    setEmailError(null);
    try {
      await recruitmentService.sendSelectionEmail({
        applicationId: application.id,
        candidateEmail: application.candidateProfile.email,
        candidateName: candidateFullName,
        vacancyTitle: activeVacancy?.title,
        subject: emailSubject.trim(),
        message: emailMessage.trim(),
      });
      setEmailSent(true);
      setIsEmailComposerOpen(false);
    } catch (err) {
      setEmailSent(false);
      setEmailError(
        err instanceof Error
          ? err.message
          : 'No se pudo enviar el correo al candidato seleccionado.'
      );
    } finally {
      setIsSendingEmail(false);
    }
  };

  const examSubmissions = application.examSubmissions || [];
  const configuredExams = activeVacancy?.exams || [];
  const submittedExamIds = new Set(examSubmissions.map((s) => s.examId));
  const pendingExams = configuredExams.filter((exam) => !submittedExamIds.has(exam.id));
  const completedConfiguredCount = configuredExams.filter((exam) =>
    submittedExamIds.has(exam.id)
  ).length;
  const areAllExamsExpanded =
    examSubmissions.length > 0 &&
    examSubmissions.every((submission) => expandedExamIds.includes(submission.examId));

  const docsToRender = application.candidateProfile.uploadedDocuments?.length
    ? application.candidateProfile.uploadedDocuments
    : [
        application.candidateProfile.cvFileName
          ? { documentId: 'legacy-cv', documentName: 'Currículum Vitae (CV)', fileName: application.candidateProfile.cvFileName, fileSize: application.candidateProfile.cvFileSize || 'PDF', fileUrl: application.candidateProfile.cvFileUrl || '#' }
          : null,
        application.candidateProfile.academicRecordFileName
          ? { documentId: 'legacy-academic', documentName: 'Récord Académico / Certificados', fileName: application.candidateProfile.academicRecordFileName, fileSize: application.candidateProfile.academicRecordSize || 'PDF', fileUrl: application.candidateProfile.academicRecordUrl || '#' }
          : null,
      ].filter((d): d is NonNullable<typeof d> => Boolean(d));

  const stages = activeVacancy?.selectionProcess || [];
  const currentStage = Math.min(
    application.currentStageIndex ?? 0,
    Math.max(0, stages.length - 1)
  );

  // Determine mandatory documents pending approval
  const mandatoryReqDocs = (activeVacancy?.requiredDocuments || []).filter(
    (d) => d.isMandatory
  );
  const countUnapprovedMandatoryDocs = (
    overrideDocId?: string,
    overrideStatus?: DocumentReviewStatus
  ): number => {
    const getStatus = (docId: string, fallback?: DocumentReviewStatus) => {
      if (overrideDocId && docId === overrideDocId && overrideStatus) {
        return overrideStatus;
      }
      return fallback || 'Pendiente de revisión';
    };

    if (mandatoryReqDocs.length > 0) {
      return mandatoryReqDocs.filter((req) => {
        const uploaded = docsToRender.find((d) => d.documentId === req.id);
        if (!uploaded) return true;
        return getStatus(uploaded.documentId, uploaded.status) !== 'Aprobado';
      }).length;
    }

    return docsToRender.filter(
      (d) => getStatus(d.documentId, d.status) !== 'Aprobado'
    ).length;
  };

  const unapprovedMandatoryDocsCount = countUnapprovedMandatoryDocs();

  const handleAttemptAdvanceStage = (appId: string, nextStageIndex: number) => {
    if (!onUpdateStage) return;
    if (nextStageIndex <= currentStage) return;

    if (unapprovedMandatoryDocsCount > 0) {
      setStageValidationError(
        `No puedes avanzar de etapa todavía: faltan ${unapprovedMandatoryDocsCount} documento(s) obligatorio(s) por aprobar.`
      );
      return;
    }

    if (pendingExams.length > 0) {
      setStageValidationError(
        `No puedes avanzar de etapa todavía: el postulante tiene ${pendingExams.length} ${
          pendingExams.length === 1 ? 'prueba pendiente' : 'pruebas pendientes'
        } por rendir.`
      );
      return;
    }

    setStageValidationError(null);
    onUpdateStage(appId, nextStageIndex);
  };

  const handleReviewDocumentWithPrompt = (
    appId: string,
    documentId: string,
    status: DocumentReviewStatus,
    comentarioRechazo?: string
  ) => {
    if (!onReviewDocument) return;
    const prevUnapproved = countUnapprovedMandatoryDocs();
    onReviewDocument(appId, documentId, status, comentarioRechazo);

    if (status === 'Aprobado') {
      const nextUnapproved = countUnapprovedMandatoryDocs(documentId, 'Aprobado');
      if (
        prevUnapproved > 0 &&
        nextUnapproved === 0 &&
        application.status !== 'Descartado' &&
        currentStage <= 1 &&
        currentStage < stages.length - 1
      ) {
        setStageValidationError(null);
        setShowAdvanceAfterDocsModal(true);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 relative space-y-6 sm:space-y-8">
        <button onClick={onClose} className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"><X className="w-5 h-5" /></button>

        <div className="flex items-start gap-4 pr-8">
          <img src={BRAND_ASSETS.isotipo} alt={COMPANY_NAME_ENV} className="w-11 h-11 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-red-50 text-[#D60000] border border-red-200 font-bold text-[10px] uppercase">Expediente Completo del Candidato</span>
              <span className="text-xs text-slate-400">ID: {application.id}</span>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">{candidateFullName}</h2>
          </div>
        </div>

        {/* Personal Data */}
        <div className="bg-slate-50 p-5 sm:p-6 rounded-xl border border-slate-200 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-2">Datos Personales Registrados</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            {[
              ['DNI:', application.candidateProfile.dni || 'No registrado'],
              ['Correo:', application.candidateProfile.email],
              ['Teléfono:', application.candidateProfile.phone],
              ['Género:', application.candidateProfile.gender],
              ['Lugar de Residencia:', application.candidateProfile.cityResidence],
              ['Fecha de Nacimiento:', application.candidateProfile.birthDate],
              ['Declaración Capacidades:', application.candidateProfile.disabilityDeclaration],
            ].map(([label, val]) => (
              <div key={label} className="space-y-0.5"><span className="text-slate-400 block text-[10px] uppercase">{label}</span><span className="font-semibold text-slate-900 break-words">{val}</span></div>
            ))}
          </div>
        </div>

        {/* Stage Control & Visual Timeline */}
        <ApplicationStageProgress
          application={application}
          stages={stages}
          validationError={stageValidationError}
          onUpdateStage={onUpdateStage ? handleAttemptAdvanceStage : undefined}
          onRequestRollback={
            onUpdateStage ? (prevIdx) => setPendingRollbackStage(prevIdx) : undefined
          }
        />

        {/* Attached Documents Review */}
        <ApplicationDocumentsReview
          application={application}
          docsToRender={docsToRender}
          onReviewDocument={onReviewDocument ? handleReviewDocumentWithPrompt : undefined}
        />

        {/* Self-Evaluation 0-5 */}
        <div className="space-y-3.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Respuesta a Filtros de Medición Técnica (Escala 0 a 5)</h3>
          <div className="space-y-2.5">
            {application.answers.map((ans, idx) => (
              <div key={idx} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div><h4 className="text-xs font-bold text-slate-900">{ans.skillName}</h4><span className="text-[10px] text-slate-500">Autoevaluación del candidato</span></div>
                <div className="flex items-center gap-2.5">
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <div key={star} className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center ${star <= ans.score ? 'bg-amber-500 text-slate-950 font-black' : 'bg-slate-200 text-slate-400'}`}>{star}</div>
                    ))}
                  </div>
                  <span className="text-xs font-extrabold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-lg border border-amber-300">{ans.score} / 5</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Exam Submissions & Pending Exams */}
        {(configuredExams.length > 0 || examSubmissions.length > 0) && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-red-600" />
                  <span>Pruebas Dinámicas & Revisión Manual</span>
                </h3>
                {configuredExams.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold">
                    {completedConfiguredCount} de {configuredExams.length} pruebas completadas
                  </span>
                )}
                {configuredExams.length > 0 &&
                  (pendingExams.length > 0 ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-extrabold">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>
                        {pendingExams.length === 1
                          ? 'Falta 1 prueba por rendir'
                          : `Faltan ${pendingExams.length} pruebas por rendir`}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-extrabold">
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      <span>Todas completadas</span>
                    </span>
                  ))}
              </div>
              <span className="text-[11px] text-slate-500">Ajusta puntajes para recalcular la nota</span>
            </div>
            {examSubmissions.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedExamIds(
                      areAllExamsExpanded ? [] : examSubmissions.map((submission) => submission.examId)
                    )
                  }
                  aria-expanded={areAllExamsExpanded}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#D60000] cursor-pointer"
                >
                  {areAllExamsExpanded ? 'Colapsar todo' : 'Expandir todo'}
                </button>
              </div>
            )}
            <div className="space-y-3">
              {examSubmissions.map((sub) => {
                const examDef = activeVacancy?.exams?.find((e) => e.id === sub.examId);
                const isMiniIpip =
                  detectPsychometricExamCategory({
                    id: examDef?.id ?? sub.examId,
                    title: examDef?.title ?? sub.examTitle,
                    examCategory: examDef?.examCategory,
                    questions: examDef?.questions ?? [],
                  }) === 'mini_ipip';
                const maxSubmissionScore = isMiniIpip ? 100 : sub.maxScore;
                const miniIpipQuestions: ExamQuestion[] =
                  examDef?.questions.length ? examDef.questions : MINI_IPIP_EXAM.questions;
                const miniIpipAnswers = new Map(
                  sub.answers.map((answer) => [answer.questionId, answer])
                );
                const miniIpipValues: Record<string, number> = {};
                miniIpipQuestions.forEach((question, index) => {
                  const answer =
                    miniIpipAnswers.get(question.id) ??
                    (!examDef?.questions.length ? sub.answers[index] : undefined);
                  const selectedIndex = answer?.selectedOptionIndexes?.[0];
                  miniIpipValues[question.id] =
                    answer?.likertValue ??
                    (answer && answer.pointsAwarded > 0
                      ? answer.pointsAwarded
                      : selectedIndex !== undefined
                        ? selectedIndex + 1
                        : 0);
                });
                const traitScores = isMiniIpip
                  ? calculateMiniIpipScores(miniIpipValues, miniIpipQuestions)
                  : sub.traitScores;
                const isExpanded = expandedExamIds.includes(sub.examId);
                const status = sub.autoSubmittedByWarnings
                  ? 'Cierre automático'
                  : sub.needsManualReview
                    ? 'Pendiente'
                    : 'Calificada';
                const handleScoreChange = (
                  questionId: string,
                  rawVal: number,
                  maxPts: number,
                  minPts = 0
                ) => {
                  if (!onUpdateExamSubmission) return;
                  const scoreValue = Number.isNaN(rawVal) ? minPts : rawVal;
                  const clamped = Math.max(
                    minPts,
                    Math.min(maxPts, isMiniIpip ? Math.round(scoreValue) : scoreValue)
                  );
                  const updatedAnswers = sub.answers.map((answer) =>
                    answer.questionId === questionId
                      ? {
                          ...answer,
                          pointsAwarded: clamped,
                          ...(isMiniIpip
                            ? {
                                likertValue: clamped,
                                selectedOptionIndexes: [clamped - 1],
                              }
                            : {}),
                        }
                      : answer
                  );
                  onUpdateExamSubmission(application.id, {
                    ...sub,
                    answers: updatedAnswers,
                    maxScore: maxSubmissionScore,
                    totalScore: updatedAnswers.reduce(
                      (score, answer) => score + answer.pointsAwarded,
                      0
                    ),
                  });
                };
                return (
                  <section key={sub.examId} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedExamIds((current) =>
                          current.includes(sub.examId)
                            ? current.filter((id) => id !== sub.examId)
                            : [sub.examId]
                        )
                      }
                      aria-expanded={isExpanded}
                      className={`flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left transition-colors cursor-pointer ${
                        isExpanded ? 'bg-red-50/60' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-extrabold text-slate-900" title={sub.examTitle}>
                          {sub.examTitle}
                        </span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-slate-600">
                            {sub.totalScore} / {maxSubmissionScore} pts
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              status === 'Cierre automático'
                                ? 'bg-red-100 text-[#D60000]'
                                : status === 'Pendiente'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {status}
                          </span>
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-bold text-[#D60000]">
                        {isExpanded ? 'Contraer' : 'Expandir'}
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </span>
                    </button>
                    {isExpanded && (
                    <div className="space-y-4 border-t border-slate-200 bg-slate-50 p-4 sm:p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900">{sub.examTitle}</h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="text-[11px] text-slate-500">Nota actual: <strong className="text-slate-900">{sub.totalScore} / {maxSubmissionScore}</strong> pts</span>
                          {((sub.warningsCount ?? 0) > 0 || sub.autoSubmittedByWarnings) && (
                            <span className="px-2 py-0.5 rounded bg-red-50 text-[#D60000] border border-red-200 text-[10px] font-bold">
                              {sub.autoSubmittedByWarnings ? `Cierre automático (${sub.warningsCount ?? 3}/3 advertencias)` : `${sub.warningsCount} advertencia(s) de salida`}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {sub.needsManualReview ? (
                          <>
                            <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /><span>Pendiente de revisión</span></span>
                            {onUpdateExamSubmission && (
                              <button type="button" onClick={() => onUpdateExamSubmission(application.id, { ...sub, totalScore: sub.answers.reduce((s, a) => s + a.pointsAwarded, 0), needsManualReview: false })} className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shadow-sm">
                                <CheckCircle2 className="w-3.5 h-3.5" /><span>Confirmar Revisión</span>
                              </button>
                            )}
                          </>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /><span>Calificada ({sub.totalScore}/{maxSubmissionScore})</span></span>
                        )}
                      </div>
                    </div>
                    {traitScores && traitScores.length > 0 && (
                      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h5 className="text-xs font-extrabold text-slate-900">
                            Resultado Mini-IPIP / Big Five
                          </h5>
                          <span className="text-[10px] font-semibold text-slate-500">
                            Referencial, no clínico
                          </span>
                        </div>
                        {isMiniIpip && (
                          <p className="text-[10px] text-slate-600">
                            Rango por rasgo: 4–20 · Bajo: 4–8 · Medio: 9–14 · Alto: 15–20
                          </p>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {traitScores.map((trait) => {
                            const itemNumbers = MINI_IPIP_TRAIT_GROUPS.find(
                              (group) => group.trait === trait.trait
                            )?.itemNumbers;
                            return (
                              <div
                                key={trait.trait}
                                className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-extrabold text-slate-900">
                                    {trait.label}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                      trait.band === 'Alto'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : trait.band === 'Medio'
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {trait.band}
                                  </span>
                                </div>
                                {isMiniIpip && itemNumbers && (
                                  <p className="text-[10px] text-slate-500">
                                    Ítems: {itemNumbers.join(', ')}
                                  </p>
                                )}
                                <p className="text-sm font-extrabold text-slate-800">
                                  {trait.score} / {trait.maxScore}
                                </p>
                                <p className="text-[10px] leading-relaxed text-slate-600">
                                  {trait.interpretation}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {sub.profileLabel &&
                      sub.answers.some(
                        (answer) =>
                          answer.bestOptionIndex !== undefined &&
                          answer.worstOptionIndex !== undefined
                      ) && (
                        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h5 className="text-xs font-extrabold text-slate-900">
                              Resultado de Juicio Situacional
                            </h5>
                            <span className="px-2.5 py-1 rounded-lg bg-red-50 text-[#D60000] border border-red-200 text-[11px] font-bold">
                              {sub.profileLabel}
                            </span>
                          </div>
                          <p className="text-sm font-extrabold text-slate-900">
                            {sub.totalScore} / {sub.maxScore} pts
                          </p>
                        </div>
                      )}
                    <div className="space-y-3">
                      {sub.answers.map((ans, qIdx) => {
                        const qDef = examDef?.questions.find((q) => q.id === ans.questionId);
                        const maxPts = isMiniIpip
                          ? 5
                          : qDef?.points ?? Math.max(ans.pointsAwarded, 10);
                        const isOpenText = qDef?.type === 'open_text' || ans.textAnswer !== undefined;
                        const minPts = isMiniIpip ? 1 : 0;
                        return (
                          <div key={ans.questionId} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                              <div className="space-y-1 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{isOpenText ? 'Respuesta Abierta' : qDef?.type === 'multiple_choice' ? 'Selección Múltiple' : 'Selección Única'}</span>
                                  <span className="text-[10px] font-bold text-slate-400">
                                    {isMiniIpip
                                      ? `Máx: ${maxPts} (escala 1–5)`
                                      : `Máx: ${maxPts} pts`}
                                  </span>
                                </div>
                                <p className="text-xs font-bold text-slate-900">{qIdx + 1}. {qDef?.text || `Pregunta ${ans.questionId}`}</p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
                                <label className="text-[10px] font-bold text-slate-500 uppercase">Puntaje:</label>
                                <input type="number" min={minPts} max={maxPts} value={ans.pointsAwarded} onChange={(e) => handleScoreChange(ans.questionId, Number(e.target.value), maxPts, minPts)} className="w-14 px-2 py-1 text-xs font-extrabold text-center bg-white border border-slate-300 rounded-md text-slate-900 focus:ring-2 focus:ring-red-500" />
                                <span className="text-xs font-bold text-slate-500">/ {maxPts}</span>
                              </div>
                            </div>
                            {ans.bestOptionIndex !== undefined &&
                              ans.worstOptionIndex !== undefined && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-900">
                                    <span className="font-extrabold">MEJOR:</span>{' '}
                                    {['A', 'B', 'C', 'D'][ans.bestOptionIndex]}
                                    {qDef?.options?.[ans.bestOptionIndex]
                                      ? ` - ${qDef.options[ans.bestOptionIndex]}`
                                      : ''}
                                  </div>
                                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-900">
                                    <span className="font-extrabold">PEOR:</span>{' '}
                                    {['A', 'B', 'C', 'D'][ans.worstOptionIndex]}
                                    {qDef?.options?.[ans.worstOptionIndex]
                                      ? ` - ${qDef.options[ans.worstOptionIndex]}`
                                      : ''}
                                  </div>
                                </div>
                              )}
                            {isOpenText && (
                              <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-2.5 text-xs text-slate-800">
                                <span className="block text-[10px] font-bold uppercase text-amber-800 mb-1">Respuesta del postulante:</span>
                                <p className="whitespace-pre-line leading-relaxed">{ans.textAnswer || '(Sin respuesta)'}</p>
                              </div>
                            )}
                            {!isOpenText && qDef?.options && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {qDef.options.map((opt, optIdx) => {
                                  const selected = ans.selectedOptionIndexes?.includes(optIdx);
                                  const correct = qDef.correctOptionIndexes?.includes(optIdx);
                                  const optionStyle = isMiniIpip
                                    ? selected
                                      ? 'bg-slate-100 border-slate-300 text-slate-900 font-semibold'
                                      : 'bg-slate-50 border-slate-200 text-slate-500'
                                    : selected && correct
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                                      : selected && !correct
                                        ? 'bg-red-50 border-red-300 text-red-800 font-semibold'
                                        : correct
                                          ? 'bg-emerald-50/40 border-emerald-200 text-emerald-800'
                                          : 'bg-slate-50 border-slate-200 text-slate-500';
                                  const optionLabel = isMiniIpip
                                    ? selected
                                      ? `Seleccionada · ${optIdx + 1}`
                                      : ''
                                    : selected && correct
                                      ? '✓ Marcada'
                                      : selected
                                        ? '✗ Marcada'
                                        : correct
                                          ? 'Correcta'
                                          : '';
                                  return (
                                    <div key={optIdx} className={`px-2.5 py-1 rounded-lg text-[11px] border flex items-center justify-between gap-1 ${optionStyle}`}>
                                      <span className="truncate">{opt}</span>
                                      <span className="text-[10px] shrink-0">{optionLabel}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    </div>
                    )}
                  </section>
                );
              })}
              {pendingExams.map((pendingExam) => (
                <section
                  key={`pending-${pendingExam.id}`}
                  className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/60 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="block truncate text-sm font-extrabold text-slate-900" title={pendingExam.title}>
                      {pendingExam.title}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-amber-900">
                      <span>Aún no rendida por el postulante</span>
                      {pendingExam.durationMinutes && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-amber-200 font-semibold">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{pendingExam.durationMinutes} min</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-200/80 text-amber-950 text-[11px] font-extrabold shrink-0">
                    Pendiente
                  </span>
                </section>
              ))}
            </div>
          </div>
        )}

        <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isSendingEmail || !application.candidateProfile.email}
                onClick={openEmailComposer}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#D60000] hover:bg-red-700 disabled:opacity-50 text-white rounded-xl text-sm font-bold cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                <span>
                  {emailSent ? 'Reenviar / Editar correo' : 'Enviar correo al seleccionado'}
                </span>
              </button>
            </div>

            {emailSent && !emailError && (
              <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Correo enviado correctamente a {application.candidateProfile.email}.</span>
              </p>
            )}

            {emailError && !isEmailComposerOpen && (
              <p className="text-xs font-semibold text-red-700 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-[#D60000] shrink-0" />
                <span>{emailError}</span>
              </p>
            )}
          </div>

          <button onClick={onClose} className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-bold cursor-pointer self-end sm:self-auto">Cerrar Expediente</button>
        </div>

        {/* Controlled Rollback Confirmation Modal */}
        {pendingRollbackStage !== null && onUpdateStage && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div
              role="alertdialog"
              aria-modal="true"
              className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </span>
                <div className="space-y-1.5">
                  <h4 className="text-base font-extrabold text-slate-900">
                    Confirmar retroceso de etapa
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    ¿Seguro que deseas retroceder al postulante de{' '}
                    <strong className="text-slate-900">«{stages[currentStage]}»</strong> a{' '}
                    <strong className="text-slate-900">«{stages[pendingRollbackStage]}»</strong>? Este cambio se reflejará en su línea de tiempo.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingRollbackStage(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetStage = pendingRollbackStage;
                    setPendingRollbackStage(null);
                    setStageValidationError(null);
                    onUpdateStage(application.id, targetStage);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#D60000] hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  Confirmar retroceso
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Assisted Advance Confirmation Modal after all mandatory docs approved */}
        {showAdvanceAfterDocsModal && onUpdateStage && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </span>
                <div className="space-y-1">
                  <h4 className="text-base font-extrabold text-slate-900">
                    Documentos obligatorios aprobados
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Todos los documentos obligatorios fueron aprobados. ¿Deseas avanzar al postulante a la siguiente etapa ahora?
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdvanceAfterDocsModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Más tarde
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAdvanceAfterDocsModal(false);
                    handleAttemptAdvanceStage(application.id, currentStage + 1);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
                >
                  Avanzar a la siguiente etapa
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Editable Email Composer Modal */}
        {isEmailComposerOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-base font-extrabold text-slate-900">
                    Redactar correo al seleccionado
                  </h4>
                  <p className="text-xs text-slate-500">
                    Para: <strong className="text-slate-700">{application.candidateProfile.email}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!isSendingEmail) setIsEmailComposerOpen(false);
                  }}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4 overflow-y-auto">
                {emailError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-900 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#D60000] shrink-0 mt-0.5" />
                    <span>{emailError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Asunto <span className="text-[#D60000]">*</span>
                  </label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    disabled={isSendingEmail}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Mensaje <span className="text-[#D60000]">*</span>
                  </label>
                  <textarea
                    rows={8}
                    value={emailMessage}
                    onChange={(e) => setEmailMessage(e.target.value)}
                    disabled={isSendingEmail}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] leading-relaxed"
                  />
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isSendingEmail}
                  onClick={() => setIsEmailComposerOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                {emailError && (
                  <button
                    type="button"
                    disabled={isSendingEmail}
                    onClick={() => void handleSendSelectionEmail()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reintentar</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={isSendingEmail}
                  onClick={() => void handleSendSelectionEmail()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D60000] hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {isSendingEmail ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Mail className="w-4 h-4" />
                  )}
                  <span>{isSendingEmail ? 'Enviando...' : 'Enviar correo'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
