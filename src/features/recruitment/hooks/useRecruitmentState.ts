import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Vacancy,
  JobApplication,
  User,
  UserRole,
  VacancyTemplate,
  VacancyExam,
  ExamSubmission,
  ExamApplicationMode,
  DocumentReviewStatus,
  CandidateProfile,
  CandidateProfileInput,
} from '@/types/recruitment';
import {
  authService,
  isCandidateProfileComplete,
} from '@/services/authService';
import {
  recruitmentService,
  getStageIndexForStatus,
  getStatusForStageIndex,
} from '@/services/recruitmentService';

export { getStageIndexForStatus, getStatusForStageIndex };

export function useRecruitmentState(initialVacancyId = '') {
  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [vacancyTemplates, setVacancyTemplates] = useState<VacancyTemplate[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [selectedVacancyId, setSelectedVacancyId] = useState<string>(initialVacancyId);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [candidateProfile, setCandidateProfile] = useState<CandidateProfile | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const applicationRequestsInProgress = useRef(new Set<string>());
  const submittedApplicationKeys = useRef(new Set<string>());

  const currentRole: UserRole = currentUser ? currentUser.role : 'candidate';
  const canManageCompany = Boolean(
    currentUser && (currentUser.role === 'company' || currentUser.role === 'admin')
  );
  const isAuthenticatedCandidate = Boolean(
    currentUser && currentUser.role === 'candidate'
  );
  const isProfileComplete = isAuthenticatedCandidate
    ? isCandidateProfileComplete(candidateProfile)
    : false;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  }, []);

  const refreshDataForUser = useCallback(async (user: User | null) => {
    const isStaff = user?.role === 'company' || user?.role === 'admin';
    try {
      const vacList = await recruitmentService.fetchVacancies();
      setVacancies(vacList);
      setSelectedVacancyId((prev) =>
        prev && vacList.some((v) => v.id === prev) ? prev : vacList[0]?.id || ''
      );

      if (user) {
        const appsList = await recruitmentService.fetchApplications();
        setApplications(appsList);
      } else {
        setApplications([]);
      }

      if (isStaff) {
        const tplList = await recruitmentService.fetchTemplates();
        setVacancyTemplates(tplList);
      } else {
        setVacancyTemplates([]);
      }
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la información desde el servidor.'
      );
    }
  }, [showToast]);

  const refreshApplicationsForVacancy = useCallback(
    async (vacancyId: string): Promise<JobApplication[]> => {
      const vacancyApplications = await recruitmentService.fetchApplications(vacancyId);
      const refreshedApplications = vacancyApplications.filter(
        (application) => application.vacancyId === vacancyId
      );
      setApplications((current) => [
        ...current.filter((application) => application.vacancyId !== vacancyId),
        ...refreshedApplications,
      ]);
      return refreshedApplications;
    },
    []
  );

  const refreshDataSilently = useCallback(async () => {
    if (!currentUser) return;
    const isStaff = currentUser.role === 'company' || currentUser.role === 'admin';
    if (!isStaff) return;
    try {
      const [vacList, appsList, tplList] = await Promise.all([
        recruitmentService.fetchVacancies(),
        recruitmentService.fetchApplications(),
        recruitmentService.fetchTemplates(),
      ]);
      setVacancies(vacList);
      setApplications(appsList);
      setVacancyTemplates(tplList);
      setSelectedVacancyId((prev) =>
        prev && vacList.some((v) => v.id === prev) ? prev : vacList[0]?.id || ''
      );
    } catch {
      // Silent background refresh ignores transient errors to avoid disturbing the user
    }
  }, [currentUser]);

  // Automatic background refresh every 15s (only when visible) and on window focus for staff
  useEffect(() => {
    if (!canManageCompany) return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshDataSilently();
      }
    }, 15000);

    const handleFocus = () => {
      void refreshDataSilently();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [canManageCompany, refreshDataSilently]);

  // Initial hydration from Express + PostgreSQL
  useEffect(() => {
    let active = true;
    (async () => {
      setIsLoading(true);
      try {
        const session = await authService.getCurrentSession();
        if (!active) return;
        setCurrentUser(session.user);
        setCandidateProfile(session.profile);
        await refreshDataForUser(session.user);
      } catch {
        if (active) {
          await refreshDataForUser(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshDataForUser]);

  const selectedVacancy =
    vacancies.find((v) => v.id === selectedVacancyId) || vacancies[0];

  const existingApplication = currentUser
    ? applications.find(
        (app) =>
          app.vacancyId === selectedVacancy?.id &&
          app.candidateId === currentUser.id
      )
    : undefined;

  const handleLoginUser = useCallback(
    async (user: User): Promise<CandidateProfile | null> => {
      setCurrentUser(user);
      let loadedProfile: CandidateProfile | null = null;
      if (user.role === 'candidate') {
        try {
          loadedProfile = await authService.getCandidateProfile();
          setCandidateProfile(loadedProfile);
        } catch {
          setCandidateProfile(null);
        }
      } else {
        setCandidateProfile(null);
      }
      await refreshDataForUser(user);
      showToast(`Bienvenido/a, ${user.fullName}`);
      return loadedProfile;
    },
    [refreshDataForUser, showToast]
  );

  const handleLogout = useCallback(async () => {
    await authService.logout();
    applicationRequestsInProgress.current.clear();
    submittedApplicationKeys.current.clear();
    setCurrentUser(null);
    setCandidateProfile(null);
    setApplications([]);
    setVacancyTemplates([]);
    await refreshDataForUser(null);
    showToast('Sesión cerrada correctamente.');
  }, [refreshDataForUser, showToast]);

  const handleSaveCandidateProfile = useCallback(
    async (input: CandidateProfileInput): Promise<CandidateProfile> => {
      if (!currentUser || currentUser.role !== 'candidate') {
        throw new Error('Debes iniciar sesión como postulante para guardar tu perfil.');
      }
      const saved = await authService.saveCandidateProfile(input);
      setCandidateProfile(saved);
      const fullName = `${saved.firstName} ${saved.lastName}`.trim();
      if (fullName && fullName !== currentUser.fullName) {
        setCurrentUser((prev) => (prev ? { ...prev, fullName } : prev));
      }
      showToast('Tu perfil de postulante ha sido guardado correctamente.');
      return saved;
    },
    [currentUser, showToast]
  );

  // --- Company / Admin mutations ---

  const handlePublishVacancy = async (newVacancy: Vacancy) => {
    if (!canManageCompany) {
      showToast('No tienes permisos para publicar convocatorias.');
      return;
    }
    try {
      const created = await recruitmentService.createVacancy(newVacancy);
      setVacancies((prev) => [created, ...prev]);
      setSelectedVacancyId(created.id);
      showToast(`¡Oferta "${created.title}" publicada exitosamente!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo publicar la convocatoria.');
    }
  };

  const handleUpdateVacancy = async (updatedVacancy: Vacancy) => {
    if (!canManageCompany) {
      showToast('No tienes permisos para editar convocatorias.');
      return;
    }
    try {
      const saved = await recruitmentService.updateVacancy(updatedVacancy);
      setVacancies((prev) => prev.map((v) => (v.id === saved.id ? saved : v)));
      setSelectedVacancyId(saved.id);
      showToast(`¡Convocatoria "${saved.title}" actualizada exitosamente!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar la convocatoria.');
    }
  };

  const handleToggleVacancyStatus = async (vacancyId: string) => {
    if (!canManageCompany) {
      showToast('No tienes permisos para cambiar el estado de la convocatoria.');
      return;
    }
    const target = vacancies.find((v) => v.id === vacancyId);
    if (!target) return;
    const nextStatus: Vacancy['status'] =
      target.status === 'cerrada' ? 'activa' : 'cerrada';
    try {
      const saved = await recruitmentService.updateVacancyStatus(vacancyId, nextStatus);
      setVacancies((prev) => prev.map((v) => (v.id === vacancyId ? saved : v)));
      showToast(
        nextStatus === 'cerrada'
          ? `Convocatoria "${saved.title}" cerrada. No recibirá nuevas postulaciones.`
          : `Convocatoria "${saved.title}" reabierta y activa nuevamente.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo cambiar el estado.');
    }
  };

  const handleDeleteVacancy = async (vacancyId: string) => {
    if (!canManageCompany) {
      showToast('No tienes permisos para eliminar convocatorias.');
      return;
    }
    const target = vacancies.find((v) => v.id === vacancyId);
    try {
      await recruitmentService.deleteVacancy(vacancyId);
      const remaining = vacancies.filter((v) => v.id !== vacancyId);
      setVacancies(remaining);
      setApplications((prev) => prev.filter((app) => app.vacancyId !== vacancyId));
      if (selectedVacancyId === vacancyId) {
        setSelectedVacancyId(remaining[0]?.id || '');
      }
      showToast(`Convocatoria "${target?.title || ''}" eliminada correctamente.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo eliminar la convocatoria.');
    }
  };

  const handleSaveTemplate = async (template: VacancyTemplate) => {
    if (!canManageCompany) return;
    try {
      const created = await recruitmentService.createTemplate(template);
      setVacancyTemplates((prev) => [created, ...prev]);
      showToast(`Plantilla "${created.name}" guardada correctamente.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo guardar la plantilla.');
    }
  };

  const handleUpdateTemplate = async (updatedTemplate: VacancyTemplate) => {
    if (!canManageCompany) return;
    try {
      const saved = await recruitmentService.updateTemplate(updatedTemplate);
      setVacancyTemplates((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
      showToast(`Plantilla "${saved.name}" actualizada correctamente.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar la plantilla.');
    }
  };

  const handleDeleteTemplate = async (templateId: string) => {
    if (!canManageCompany) return;
    try {
      await recruitmentService.deleteTemplate(templateId);
      setVacancyTemplates((prev) => prev.filter((t) => t.id !== templateId));
      showToast('Plantilla eliminada.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo eliminar la plantilla.');
    }
  };

  const handleUpdateAppStatus = async (
    appId: string,
    status: JobApplication['status']
  ) => {
    if (!canManageCompany) return;
    try {
      const updated = await recruitmentService.updateApplicationStageStatus(appId, {
        status,
      });
      setApplications((prev) => prev.map((app) => (app.id === appId ? updated : app)));
      showToast(`Estado de postulación actualizado a "${updated.status}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar el estado.');
    }
  };

  const handleUpdateAppStage = async (appId: string, stageIndex: number) => {
    if (!canManageCompany) return;
    try {
      const updated = await recruitmentService.updateApplicationStageStatus(appId, {
        currentStageIndex: stageIndex,
      });
      setApplications((prev) => prev.map((app) => (app.id === appId ? updated : app)));
      showToast(
        `Etapa ${updated.currentStageIndex + 1} actualizada • Estado: "${updated.status}"`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar la etapa.');
    }
  };

  const handleSaveVacancyExams = async (
    vacancyId: string,
    exams: VacancyExam[],
    examAccessMode?: ExamApplicationMode
  ) => {
    if (!canManageCompany) return;
    try {
      const savedExams = await recruitmentService.saveVacancyExams(
        vacancyId,
        exams,
        examAccessMode
      );
      setVacancies((prev) =>
        prev.map((v) =>
          v.id === vacancyId
            ? {
                ...v,
                exams: savedExams,
                ...(examAccessMode ? { examAccessMode } : {}),
                updatedAt: new Date().toISOString(),
              }
            : v
        )
      );
      showToast('Configuración de pruebas actualizada correctamente.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudieron guardar las pruebas.');
    }
  };

  const handleUpdateExamSubmission = async (
    appId: string,
    updatedSubmission: ExamSubmission
  ) => {
    if (!canManageCompany) return;
    if (!updatedSubmission.id) {
      showToast('No se encontró el identificador de la evaluación para calificar.');
      return;
    }
    const scores: Record<string, number> = {};
    for (const ans of updatedSubmission.answers) {
      scores[ans.questionId] = ans.pointsAwarded;
    }
    try {
      const graded = await recruitmentService.gradeSubmission(
        updatedSubmission.id,
        scores
      );
      setApplications((prev) =>
        prev.map((app) => {
          if (app.id !== appId) return app;
          return {
            ...app,
            examSubmissions: (app.examSubmissions || []).map((sub) =>
              sub.examId === graded.examId ? graded : sub
            ),
          };
        })
      );
      if (!graded.needsManualReview) {
        showToast('Calificación guardada correctamente.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo guardar la calificación.');
    }
  };

  const handleReviewCandidateDocument = async (
    appId: string,
    documentId: string,
    status: DocumentReviewStatus,
    comentarioRechazo?: string
  ) => {
    if (!canManageCompany) return;
    try {
      const updated = await recruitmentService.reviewDocument(
        appId,
        documentId,
        status,
        comentarioRechazo
      );
      setApplications((prev) => prev.map((app) => (app.id === appId ? updated : app)));
      const docLabel =
        updated.candidateProfile.uploadedDocuments?.find(
          (d) => d.documentId === documentId
        )?.documentName || 'adjunto';
      if (status === 'Aprobado') {
        showToast(`Documento "${docLabel}" aprobado.`);
      } else if (status === 'Rechazado') {
        showToast(
          `Documento "${docLabel}" rechazado con observación para el postulante.`
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo revisar el documento.');
    }
  };

  // --- Candidate mutations ---

  const handleSubmitApplication = async (newApp: JobApplication) => {
    if (!currentUser || currentUser.role !== 'candidate') {
      showToast('Debes iniciar sesión como postulante para enviar tu postulación.');
      return;
    }
    const applicationKey = `${currentUser.id}:${newApp.vacancyId}`;
    if (
      applications.some(
        (application) =>
          application.candidateId === currentUser.id &&
          application.vacancyId === newApp.vacancyId
      ) ||
      submittedApplicationKeys.current.has(applicationKey)
    ) {
      showToast('Ya estás postulado a esta convocatoria.');
      return;
    }
    if (applicationRequestsInProgress.current.has(applicationKey)) return;

    applicationRequestsInProgress.current.add(applicationKey);
    try {
      const refreshedApplications = await refreshApplicationsForVacancy(
        newApp.vacancyId
      );
      if (
        refreshedApplications.some(
          (application) => application.candidateId === currentUser.id
        )
      ) {
        submittedApplicationKeys.current.add(applicationKey);
        showToast('Ya estás postulado a esta convocatoria.');
        return;
      }

      const created = await recruitmentService.createApplication(newApp);
      submittedApplicationKeys.current.add(applicationKey);
      setApplications((prev) =>
        prev.some(
          (application) =>
            application.candidateId === created.candidateId &&
            application.vacancyId === created.vacancyId
        )
          ? prev
          : [created, ...prev]
      );
      const p = created.candidateProfile;
      setCandidateProfile({
        id: p.id,
        userId: p.userId,
        firstName: p.firstName,
        lastName: p.lastName,
        email: p.email,
        phone: p.phone,
        gender: p.gender,
        birthDate: p.birthDate,
        cityResidence: p.cityResidence,
        disabilityDeclaration: p.disabilityDeclaration,
        disabilityDetails: p.disabilityDetails,
        isComplete: true,
      });
      const updatedFullName = `${p.firstName} ${p.lastName}`.trim();
      if (updatedFullName && updatedFullName !== currentUser.fullName) {
        setCurrentUser((prev) => (prev ? { ...prev, fullName: updatedFullName } : prev));
      }
      showToast(
        '¡Postulación enviada con éxito! La empresa ha sido notificada con tus respuestas.'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo enviar tu postulación.');
    } finally {
      applicationRequestsInProgress.current.delete(applicationKey);
    }
  };

  const handleWithdrawApplication = async (appId: string) => {
    if (!currentUser || currentUser.role !== 'candidate') return;
    const applicationToWithdraw = applications.find(
      (application) => application.id === appId
    );
    try {
      await recruitmentService.deleteApplication(appId);
      setApplications((prev) => prev.filter((a) => a.id !== appId));
      if (applicationToWithdraw) {
        submittedApplicationKeys.current.delete(
          `${currentUser.id}:${applicationToWithdraw.vacancyId}`
        );
      }
      showToast('Has retirado tu postulación correctamente.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo retirar la postulación.');
    }
  };

  const handleSubmitCandidateExam = async (
    appId: string,
    submission: ExamSubmission
  ) => {
    if (!currentUser || currentUser.role !== 'candidate') return;
    try {
      const response = await recruitmentService.submitExam(appId, submission);
      const graded: ExamSubmission = {
        ...response,
        answers: response.answers.map((answer) => {
          const localAnswer = submission.answers.find(
            (item) => item.questionId === answer.questionId
          );
          return localAnswer ? { ...answer, ...localAnswer } : answer;
        }),
        traitScores: response.traitScores || submission.traitScores,
        profileLabel: response.profileLabel || submission.profileLabel,
      };
      setApplications((prev) =>
        prev.map((app) => {
          if (app.id !== appId) return app;
          const existing = app.examSubmissions || [];
          const hasExisting = existing.some((s) => s.examId === graded.examId);
          return {
            ...app,
            examSubmissions: hasExisting
              ? existing.map((s) => (s.examId === graded.examId ? graded : s))
              : [...existing, graded],
          };
        })
      );
      showToast(
        graded.autoSubmittedByTimeout
          ? 'Tiempo límite finalizado. Tu evaluación se envió automáticamente.'
          : graded.autoSubmittedByWarnings
            ? 'Evaluación cerrada y enviada automáticamente por alcanzar el límite de 3 advertencias.'
            : '¡Prueba enviada y calificada correctamente!'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo enviar la evaluación.');
    }
  };

  const handleResubmitCandidateDocument = async (
    appId: string,
    documentId: string,
    updatedFile: {
      fileName: string;
      fileSize: string;
      fileUrl: string;
      storageProvider?: 'local' | 'google_drive';
    }
  ) => {
    if (!currentUser || currentUser.role !== 'candidate') return;
    try {
      const updated = await recruitmentService.resubmitDocument(
        appId,
        documentId,
        updatedFile
      );
      setApplications((prev) => prev.map((app) => (app.id === appId ? updated : app)));
      const docLabel =
        updated.candidateProfile.uploadedDocuments?.find(
          (d) => d.documentId === documentId
        )?.documentName || 'adjunto';
      showToast(
        `Documento "${docLabel}" subsanado y enviado nuevamente a revisión.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo subsanar el documento.');
    }
  };

  return {
    vacancies,
    vacancyTemplates,
    applications,
    selectedVacancyId,
    setSelectedVacancyId,
    selectedVacancy,
    existingApplication,
    currentUser,
    currentRole,
    canManageCompany,
    isAuthenticatedCandidate,
    candidateProfile,
    isProfileComplete,
    isLoading,
    toastMessage,
    showToast,
    handleLogout,
    handleSaveCandidateProfile,
    handlePublishVacancy,
    handleUpdateVacancy,
    handleToggleVacancyStatus,
    handleDeleteVacancy,
    handleSaveTemplate,
    handleUpdateTemplate,
    handleDeleteTemplate,
    handleSubmitApplication,
    refreshApplicationsForVacancy,
    handleWithdrawApplication,
    handleUpdateAppStatus,
    handleUpdateAppStage,
    handleSubmitCandidateExam,
    handleSaveVacancyExams,
    handleUpdateExamSubmission,
    handleReviewCandidateDocument,
    handleResubmitCandidateDocument,
    handleLoginUser,
  };
}
