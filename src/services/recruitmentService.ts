import {
  Vacancy,
  VacancyTemplate,
  VacancyExam,
  ExamApplicationMode,
  ExamSubmission,
  JobApplication,
  UploadedDocument,
  DocumentReviewStatus,
} from '@/types/recruitment';
import { apiRequest } from '@/services/apiClient';

export const getStageIndexForStatus = (
  status: JobApplication['status'],
  totalStages: number,
  fallbackIndex = 0
): number => {
  const maxIdx = Math.max(0, totalStages - 1);
  switch (status) {
    case 'Postulado':
      return 0;
    case 'En Revisión':
      return Math.min(1, maxIdx);
    case 'Preseleccionado':
      return Math.min(2, maxIdx);
    case 'Entrevistado':
      return Math.min(3, maxIdx);
    case 'Contratado':
      return maxIdx;
    case 'Descartado':
    default:
      return fallbackIndex;
  }
};

export const getStatusForStageIndex = (
  stageIndex: number,
  totalStages: number
): JobApplication['status'] => {
  const maxIdx = Math.max(0, totalStages - 1);
  if (stageIndex <= 0) return 'Postulado';
  if (totalStages >= 2 && stageIndex >= maxIdx) return 'Contratado';
  if (stageIndex === 1) return 'En Revisión';
  if (stageIndex === 2) return 'Preseleccionado';
  return 'Entrevistado';
};

export const normalizeUploadedDocs = (app: JobApplication): UploadedDocument[] => {
  const baseDocs: UploadedDocument[] = app.candidateProfile.uploadedDocuments?.length
    ? app.candidateProfile.uploadedDocuments
    : [
        app.candidateProfile.cvFileName
          ? {
              documentId: 'legacy-cv',
              documentName: 'Currículum Vitae (CV)',
              fileName: app.candidateProfile.cvFileName,
              fileSize: app.candidateProfile.cvFileSize || 'PDF',
              fileUrl: app.candidateProfile.cvFileUrl || '#',
              storageProvider: 'local' as const,
            }
          : null,
        app.candidateProfile.academicRecordFileName
          ? {
              documentId: 'legacy-academic',
              documentName: 'Récord Académico / Certificados',
              fileName: app.candidateProfile.academicRecordFileName,
              fileSize: app.candidateProfile.academicRecordSize || 'PDF',
              fileUrl: app.candidateProfile.academicRecordUrl || '#',
              storageProvider: 'local' as const,
            }
          : null,
      ].filter((d): d is NonNullable<typeof d> => Boolean(d));

  return baseDocs.map((doc) => ({
    ...doc,
    status: doc.status || 'Pendiente de revisión',
  }));
};

export const recruitmentService = {
  /** GET /api/vacancies */
  async fetchVacancies(): Promise<Vacancy[]> {
    const res = await apiRequest<{ vacancies: Vacancy[] }>('/api/vacancies');
    return res.vacancies || [];
  },

  /** POST /api/vacancies */
  async createVacancy(vacancy: Vacancy): Promise<Vacancy> {
    const res = await apiRequest<{ vacancy: Vacancy }>('/api/vacancies', {
      method: 'POST',
      body: JSON.stringify(vacancy),
    });
    return res.vacancy;
  },

  /** PUT /api/vacancies/:id */
  async updateVacancy(vacancy: Vacancy): Promise<Vacancy> {
    const res = await apiRequest<{ vacancy: Vacancy }>(
      `/api/vacancies/${encodeURIComponent(vacancy.id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(vacancy),
      }
    );
    return res.vacancy;
  },

  /** PATCH /api/vacancies/:id/status */
  async updateVacancyStatus(
    vacancyId: string,
    status: Vacancy['status']
  ): Promise<Vacancy> {
    const res = await apiRequest<{ vacancy: Vacancy }>(
      `/api/vacancies/${encodeURIComponent(vacancyId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
    return res.vacancy;
  },

  /** DELETE /api/vacancies/:id */
  async deleteVacancy(vacancyId: string): Promise<void> {
    await apiRequest<{ ok: boolean }>(
      `/api/vacancies/${encodeURIComponent(vacancyId)}`,
      { method: 'DELETE' }
    );
  },

  /** GET /api/templates */
  async fetchTemplates(): Promise<VacancyTemplate[]> {
    const res = await apiRequest<{ templates: VacancyTemplate[] }>('/api/templates');
    return res.templates || [];
  },

  /** POST /api/templates */
  async createTemplate(template: VacancyTemplate): Promise<VacancyTemplate> {
    const res = await apiRequest<{ template: VacancyTemplate }>('/api/templates', {
      method: 'POST',
      body: JSON.stringify(template),
    });
    return res.template;
  },

  /** PUT /api/templates/:id */
  async updateTemplate(template: VacancyTemplate): Promise<VacancyTemplate> {
    const res = await apiRequest<{ template: VacancyTemplate }>(
      `/api/templates/${encodeURIComponent(template.id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(template),
      }
    );
    return res.template;
  },

  /** DELETE /api/templates/:id */
  async deleteTemplate(templateId: string): Promise<void> {
    await apiRequest<{ ok: boolean }>(
      `/api/templates/${encodeURIComponent(templateId)}`,
      { method: 'DELETE' }
    );
  },

  /** GET /api/applications */
  async fetchApplications(vacancyId?: string): Promise<JobApplication[]> {
    const qs = vacancyId ? `?vacancyId=${encodeURIComponent(vacancyId)}` : '';
    const res = await apiRequest<{ applications: JobApplication[] }>(
      `/api/applications${qs}`
    );
    return res.applications || [];
  },

  /** POST /api/applications */
  async createApplication(app: JobApplication): Promise<JobApplication> {
    const res = await apiRequest<{ application: JobApplication }>('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        vacancyId: app.vacancyId,
        answers: app.answers,
        uploadedDocuments: app.candidateProfile.uploadedDocuments || [],
        candidateProfile: app.candidateProfile,
      }),
    });
    return res.application;
  },

  /** PATCH /api/applications/:id/stage-status */
  async updateApplicationStageStatus(
    appId: string,
    payload: { status?: JobApplication['status']; currentStageIndex?: number; notes?: string }
  ): Promise<JobApplication> {
    const res = await apiRequest<{ application: JobApplication }>(
      `/api/applications/${encodeURIComponent(appId)}/stage-status`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.application;
  },

  /** DELETE /api/applications/:id */
  async deleteApplication(appId: string): Promise<void> {
    await apiRequest<{ ok: boolean }>(
      `/api/applications/${encodeURIComponent(appId)}`,
      { method: 'DELETE' }
    );
  },

  /** PATCH /api/applications/:id/documents/:docId/review */
  async reviewDocument(
    appId: string,
    docId: string,
    status: DocumentReviewStatus,
    comentarioRechazo?: string
  ): Promise<JobApplication> {
    const res = await apiRequest<{ application: JobApplication }>(
      `/api/applications/${encodeURIComponent(appId)}/documents/${encodeURIComponent(docId)}/review`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, comentarioRechazo }),
      }
    );
    return res.application;
  },

  /** POST /api/applications/:id/documents/:docId/resubmit */
  async resubmitDocument(
    appId: string,
    docId: string,
    updatedFile: {
      fileName: string;
      fileSize: string;
      fileUrl: string;
      storageProvider?: 'local' | 'google_drive';
    }
  ): Promise<JobApplication> {
    const res = await apiRequest<{ application: JobApplication }>(
      `/api/applications/${encodeURIComponent(appId)}/documents/${encodeURIComponent(docId)}/resubmit`,
      {
        method: 'POST',
        body: JSON.stringify(updatedFile),
      }
    );
    return res.application;
  },

  /** PUT /api/vacancies/:id/exams */
  async saveVacancyExams(
    vacancyId: string,
    exams: VacancyExam[],
    examAccessMode?: ExamApplicationMode
  ): Promise<VacancyExam[]> {
    const res = await apiRequest<{ exams: VacancyExam[] }>(
      `/api/vacancies/${encodeURIComponent(vacancyId)}/exams`,
      {
        method: 'PUT',
        body: JSON.stringify({ exams, examAccessMode }),
      }
    );
    return res.exams || [];
  },

  /** POST /api/applications/:id/exams/:examId/submit */
  async submitExam(
    appId: string,
    submission: ExamSubmission
  ): Promise<ExamSubmission> {
    const res = await apiRequest<{ submission: ExamSubmission }>(
      `/api/applications/${encodeURIComponent(appId)}/exams/${encodeURIComponent(submission.examId)}/submit`,
      {
        method: 'POST',
        body: JSON.stringify({
          answers: submission.answers.map((a) => ({
            questionId: a.questionId,
            selectedOptionIndexes: a.selectedOptionIndexes,
            textAnswer: a.textAnswer,
            likertValue: a.likertValue,
            bestOptionIndex: a.bestOptionIndex,
            worstOptionIndex: a.worstOptionIndex,
            pointsAwarded: a.pointsAwarded,
          })),
          warningsCount: submission.warningsCount ?? 0,
          autoSubmittedByWarnings: Boolean(submission.autoSubmittedByWarnings),
          autoSubmittedByTimeout: Boolean(submission.autoSubmittedByTimeout),
          traitScores: submission.traitScores,
          profileLabel: submission.profileLabel,
        }),
      }
    );
    return res.submission;
  },

  /** PATCH /api/submissions/:submissionId/grade */
  async gradeSubmission(
    submissionId: string,
    scores: Record<string, number>
  ): Promise<ExamSubmission> {
    const res = await apiRequest<{ submission: ExamSubmission }>(
      `/api/submissions/${encodeURIComponent(submissionId)}/grade`,
      {
        method: 'PATCH',
        body: JSON.stringify({ scores }),
      }
    );
    return res.submission;
  },

  /**
   * POST /api/applications/:id/notify-selection
   * Envío real de correo al candidato seleccionado por RR. HH.
   * Nota: Si el endpoint aún no está expuesto en el backend, apiRequest lanzará
   * un error real que la UI mostrará con opción de reintento (sin simular éxito).
   */
  async sendSelectionEmail(payload: {
    applicationId: string;
    candidateEmail: string;
    candidateName: string;
    vacancyTitle?: string;
    subject: string;
    message: string;
  }): Promise<{ ok: boolean; message?: string }> {
    return apiRequest<{ ok: boolean; message?: string }>(
      `/api/applications/${encodeURIComponent(payload.applicationId)}/notify-selection`,
      {
        method: 'POST',
        body: JSON.stringify({
          candidateEmail: payload.candidateEmail,
          candidateName: payload.candidateName,
          vacancyTitle: payload.vacancyTitle,
          subject: payload.subject,
          message: payload.message,
        }),
      }
    );
  },
};
