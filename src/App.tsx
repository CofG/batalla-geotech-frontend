import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, UserCheck, Loader2 } from 'lucide-react';
import { BRAND_ASSETS, COMPANY_NAME_ENV } from '@/features/recruitment/data/initialData';
import { JobApplication } from '@/types/recruitment';
import { useRecruitmentState } from '@/features/recruitment/hooks/useRecruitmentState';
import { isCandidateProfileComplete } from '@/services/authService';
import { Navbar, NavTab } from '@/components/Navbar';
import { AuthModal } from '@/features/auth/components/AuthModal';
import { CandidateProfileModal } from '@/features/recruitment/components/candidate/CandidateProfileModal';
import { AdminVacancyCreator } from '@/features/recruitment/components/admin/AdminVacancyCreator';
import { AdminApplicationsList } from '@/features/recruitment/components/admin/AdminApplicationsList';
import { AdminVacancyExams } from '@/features/recruitment/components/admin/AdminVacancyExams';
import { AdminUsersList } from '@/features/users/components/AdminUsersList';
import { AdminLogsView } from '@/features/users/components/AdminLogsView';
import { JobPublicView } from '@/features/recruitment/components/candidate/JobPublicView';
import { ActiveVacanciesPortal } from '@/features/recruitment/components/candidate/ActiveVacanciesPortal';
import { ApplicationWizardModal } from '@/features/recruitment/components/candidate/ApplicationWizardModal';
import { SystemFallbackView } from '@/components/SystemFallbackView';

const VALID_TABS: NavTab[] = [
  'public',
  'admin-create',
  'admin-edit',
  'admin-exams',
  'admin-apps',
  'admin-users',
  'admin-logs',
];

function getInitialUrlState(): {
  tab: NavTab;
  view: 'list' | 'detail';
  vacancyId: string;
} {
  if (typeof window === 'undefined') {
    return { tab: 'public', view: 'list', vacancyId: '' };
  }
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab') as NavTab | null;
  const tab: NavTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'public';
  const rawView = params.get('view');
  const view: 'list' | 'detail' = rawView === 'detail' ? 'detail' : 'list';
  const vacancyId = params.get('vacancyId') || '';
  return { tab, view, vacancyId };
}

export default function App() {
  const initialUrlState = getInitialUrlState();

  const {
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
    handleWithdrawApplication,
    handleUpdateAppStatus,
    handleUpdateAppStage,
    handleSubmitCandidateExam,
    handleSaveVacancyExams,
    handleUpdateExamSubmission,
    handleReviewCandidateDocument,
    handleResubmitCandidateDocument,
    handleLoginUser,
    refreshApplicationsForVacancy,
  } = useRecruitmentState(initialUrlState.vacancyId);

  const [activeTab, setActiveTab] = useState<NavTab>(initialUrlState.tab);
  const [publicViewMode, setPublicViewMode] = useState<'list' | 'detail'>(
    initialUrlState.view
  );

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register' | 'reset-password'>('login');
  const [initialResetToken, setInitialResetToken] = useState('');

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalReason, setProfileModalReason] = useState<'onboarding' | 'apply' | 'edit'>(
    'onboarding'
  );
  const [pendingApplyAfterProfile, setPendingApplyAfterProfile] = useState(false);
  const [pendingApplyAfterAuth, setPendingApplyAfterAuth] = useState(false);

  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isUnknownRoute, setIsUnknownRoute] = useState(() => {
    const path = window.location.pathname;
    return path !== '/' && path !== '/index.html';
  });

  const handleGoHomeFromFallback = () => {
    window.history.replaceState({}, '', '/');
    setIsUnknownRoute(false);
    setActiveTab('public');
    setPublicViewMode('list');
  };

  // Strict route guard: visitors and candidates never access admin tabs; logs only for admin
  useEffect(() => {
    if (isLoading) return;
    if (!canManageCompany && activeTab !== 'public') {
      setActiveTab('public');
      return;
    }
    if (activeTab === 'admin-logs' && currentRole !== 'admin') {
      setActiveTab('admin-apps');
    }
  }, [isLoading, canManageCompany, currentRole, activeTab]);

  // Direct staff users to admin dashboard once session hydrates when no staff tab was requested
  useEffect(() => {
    if (isLoading) return;
    if (canManageCompany && activeTab === 'public' && publicViewMode === 'list') {
      setActiveTab('admin-apps');
    }
  }, [isLoading, canManageCompany, activeTab, publicViewMode]);

  // Persist tab, view mode, and selected vacancy ID in URL query params (for F5 reloads)
  useEffect(() => {
    if (isUnknownRoute || isLoading) return;
    const params = new URLSearchParams(window.location.search);
    params.set('tab', activeTab);
    if (selectedVacancyId) {
      params.set('vacancyId', selectedVacancyId);
    } else {
      params.delete('vacancyId');
    }
    if (activeTab === 'public') {
      params.set('view', publicViewMode);
    } else {
      params.delete('view');
    }
    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', nextUrl);
  }, [activeTab, publicViewMode, selectedVacancyId, isUnknownRoute, isLoading]);

  // Open reset-password modal automatically when a recovery link (?resetToken=...) is opened
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get('resetToken');
    if (tokenParam) {
      setInitialResetToken(tokenParam);
      setAuthInitialMode('reset-password');
      setIsAuthOpen(true);
      params.delete('resetToken');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, []);

  const openAuthModal = (mode: 'login' | 'register', resumeApply = false) => {
    setInitialResetToken('');
    setAuthInitialMode(mode);
    setPendingApplyAfterAuth(resumeApply);
    setIsAuthOpen(true);
  };

  const openProfileModal = (reason: 'onboarding' | 'apply' | 'edit', resumeApply = false) => {
    setProfileModalReason(reason);
    setPendingApplyAfterProfile(resumeApply);
    setIsProfileModalOpen(true);
  };

  const routeToExistingApplication = (application: JobApplication) => {
    setIsWizardOpen(false);
    setIsProfileModalOpen(false);
    setPendingApplyAfterAuth(false);
    setPendingApplyAfterProfile(false);
    setActiveTab('public');
    setPublicViewMode('detail');
    setSelectedVacancyId(application.vacancyId);
    showToast(
      application.status === 'Descartado'
        ? 'Tu postulación ya finalizó (Descartado).'
        : 'Ya estás postulado. Te dirigimos a la convocatoria para continuar con Evaluaciones Técnicas.'
    );
  };

  const refreshAndRouteToExistingApplication = async (
    userId: string,
    vacancyId: string
  ): Promise<boolean> => {
    const vacancyApplications = await refreshApplicationsForVacancy(vacancyId);
    const existingVacancyApplication = vacancyApplications.find(
      (application) =>
        application.candidateId === userId && application.vacancyId === vacancyId
    );
    if (!existingVacancyApplication) return false;

    routeToExistingApplication(existingVacancyApplication);
    return true;
  };

  const handleStartApplicationFlow = async () => {
    if (!selectedVacancy) return;
    if (!currentUser) {
      openAuthModal('login', true);
      return;
    }
    if (currentUser.role !== 'candidate') {
      showToast('Las cuentas de Empresa / TI no pueden postular a convocatorias.');
      return;
    }
    try {
      if (
        await refreshAndRouteToExistingApplication(
          currentUser.id,
          selectedVacancy.id
        )
      ) {
        return;
      }
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'No se pudo verificar tu postulación. Inténtalo nuevamente.'
      );
      return;
    }
    if (selectedVacancy.status === 'cerrada') {
      showToast('Esta convocatoria está cerrada y no acepta nuevas postulaciones.');
      return;
    }
    if (!isProfileComplete) {
      openProfileModal('apply', true);
      return;
    }
    setIsWizardOpen(true);
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#f7f7f7] text-slate-800 flex flex-col font-sans selection:bg-[#D60000] selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 sm:top-20 left-3 right-3 sm:left-auto sm:right-4 z-50 w-auto sm:max-w-md max-w-full bg-white text-slate-900 px-4 py-3 rounded-2xl shadow-lg border border-slate-200 flex items-start sm:items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#D60000] shrink-0 mt-0.5 sm:mt-0" />
          <span className="text-xs font-bold leading-snug break-words min-w-0 flex-1">
            {toastMessage}
          </span>
        </div>
      )}

      {/* Main Navbar */}
      <Navbar
        currentUser={currentUser}
        candidateApplications={
          currentUser?.role === 'candidate'
            ? applications.filter((application) => application.candidateId === currentUser.id)
            : []
        }
        isProfileComplete={isProfileComplete}
        onOpenAuth={(mode) => openAuthModal(mode, false)}
        onOpenProfile={() =>
          openProfileModal(isProfileComplete ? 'edit' : 'onboarding', false)
        }
        onLogout={() => {
          void handleLogout();
          setActiveTab('public');
          setPublicViewMode('list');
          setIsAuthOpen(false);
          setIsProfileModalOpen(false);
          setIsWizardOpen(false);
          setPendingApplyAfterAuth(false);
          setPendingApplyAfterProfile(false);
        }}
        vacancies={vacancies}
        selectedVacancyId={selectedVacancyId}
        onSelectVacancy={(id) => {
          setSelectedVacancyId(id);
          setPublicViewMode('detail');
          setActiveTab('public');
        }}
        onGoToPublicList={() => setPublicViewMode('list')}
        activeTab={activeTab}
        publicViewMode={publicViewMode}
        setActiveTab={(tab) => {
          if (tab !== 'public' && !canManageCompany) {
            return;
          }
          setActiveTab(tab);
        }}
      />

      {/* Incomplete Candidate Profile Mandatory Banner */}
      {isAuthenticatedCandidate && !isProfileComplete && activeTab === 'public' && (
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5">
          <div
            role="status"
            className="bg-white border border-amber-300 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="p-2 rounded-xl bg-amber-100 text-amber-800 shrink-0 mt-0.5">
                <AlertCircle className="w-4 h-4" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <h2 className="text-xs sm:text-sm font-extrabold text-slate-900">
                  Completa tu perfil de postulante para poder postular
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tu cuenta está activa, pero faltan datos obligatorios (nombre, apellido, teléfono, género, fecha de nacimiento, ciudad y declaración de discapacidad). Se guardarán para futuras convocatorias.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openProfileModal('onboarding', false)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#D60000] hover:bg-red-700 text-white shadow-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>Completar mi perfil</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Container Body */}
      <main className="flex-1 w-full min-w-0 py-1 sm:py-2">
        {isUnknownRoute ? (
          <SystemFallbackView
            mode="not-found"
            onGoHome={handleGoHomeFromFallback}
          />
        ) : isLoading ? (
          <div className="w-full py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#D60000]" />
            <span className="text-xs font-semibold">Cargando portal de convocatorias...</span>
          </div>
        ) : (
          <>
            {activeTab === 'public' && !canManageCompany && publicViewMode === 'list' && (
              <ActiveVacanciesPortal
                vacancies={vacancies}
                applications={applications}
                currentUser={currentUser}
                onSelectVacancyDetail={(vacancyId) => {
                  setSelectedVacancyId(vacancyId);
                  setPublicViewMode('detail');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeTab === 'public' &&
              (canManageCompany || publicViewMode === 'detail') &&
              selectedVacancy && (
                <JobPublicView
                  vacancy={selectedVacancy}
                  activeVacancies={vacancies.filter((v) => v.status === 'activa')}
                  onSelectVacancy={(vacancyId) => {
                    setSelectedVacancyId(vacancyId);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  currentUser={currentUser}
                  currentRole={currentRole}
                  existingApplication={existingApplication}
                  applicantsCount={
                    applications.filter((a) => a.vacancyId === selectedVacancy.id).length
                  }
                  onStartApplication={handleStartApplicationFlow}
                  onOpenAuth={() => openAuthModal('login', true)}
                  onWithdrawApplication={(id) => {
                    void handleWithdrawApplication(id);
                  }}
                  onToggleVacancyStatus={(id) => {
                    void handleToggleVacancyStatus(id);
                  }}
                  onDeleteVacancy={(id) => {
                    void handleDeleteVacancy(id);
                    setActiveTab('admin-apps');
                  }}
                  onEditVacancy={() => setActiveTab('admin-edit')}
                  onBackToApps={() => setActiveTab('admin-apps')}
                  onBackToList={
                    !canManageCompany
                      ? () => {
                          setPublicViewMode('list');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      : undefined
                  }
                  onSubmitExam={(appId, submission) => {
                    void handleSubmitCandidateExam(appId, submission);
                  }}
                  onResubmitDocument={(appId, docId, file) => {
                    void handleResubmitCandidateDocument(appId, docId, file);
                  }}
                />
              )}

            {activeTab === 'public' &&
              (canManageCompany || publicViewMode === 'detail') &&
              !selectedVacancy && (
                <div className="w-full px-4 sm:px-6 lg:px-8 py-16 text-center">
                  <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-3">
                    <h2 className="text-lg font-extrabold text-slate-900">
                      No hay convocatorias disponibles
                    </h2>
                    <p className="text-xs text-slate-500">
                      Actualmente no hay ofertas publicadas en la plataforma.
                    </p>
                    {canManageCompany && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('admin-create')}
                        className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#D60000] hover:bg-red-700 text-white cursor-pointer"
                      >
                        Crear Nueva Convocatoria
                      </button>
                    )}
                  </div>
                </div>
              )}

            {activeTab === 'admin-create' && canManageCompany && (
              <AdminVacancyCreator
                key="create-vacancy"
                mode="create"
                existingVacancies={vacancies}
                templates={vacancyTemplates}
                onPublishVacancy={(vac) => {
                  void handlePublishVacancy(vac);
                  setActiveTab('admin-apps');
                }}
                onSaveTemplate={(tpl) => {
                  void handleSaveTemplate(tpl);
                }}
                onUpdateTemplate={(tpl) => {
                  void handleUpdateTemplate(tpl);
                }}
                onDeleteTemplate={(id) => {
                  void handleDeleteTemplate(id);
                }}
                onCancel={() => setActiveTab('admin-apps')}
              />
            )}

            {activeTab === 'admin-edit' && canManageCompany && selectedVacancy && (
              <AdminVacancyCreator
                key={`edit-${selectedVacancy.id}`}
                mode="edit"
                initialVacancy={selectedVacancy}
                existingVacancies={vacancies}
                templates={vacancyTemplates}
                onPublishVacancy={(vac) => {
                  void handleUpdateVacancy(vac);
                  setActiveTab('admin-apps');
                }}
                onSaveTemplate={(tpl) => {
                  void handleSaveTemplate(tpl);
                }}
                onUpdateTemplate={(tpl) => {
                  void handleUpdateTemplate(tpl);
                }}
                onDeleteTemplate={(id) => {
                  void handleDeleteTemplate(id);
                }}
                onCancel={() => setActiveTab('admin-apps')}
              />
            )}

            {activeTab === 'admin-exams' && canManageCompany && (
              <AdminVacancyExams
                vacancies={vacancies}
                selectedVacancyId={selectedVacancyId}
                onSelectVacancy={setSelectedVacancyId}
                onSaveVacancyExams={(vacId, exams, mode) => {
                  void handleSaveVacancyExams(vacId, exams, mode);
                }}
                onBackToApps={() => setActiveTab('admin-apps')}
              />
            )}

            {activeTab === 'admin-apps' && canManageCompany && (
              <AdminApplicationsList
                applications={applications}
                vacancies={vacancies}
                selectedVacancyId={selectedVacancyId}
                onSelectVacancy={setSelectedVacancyId}
                onUpdateStatus={(appId, status) => {
                  void handleUpdateAppStatus(appId, status);
                }}
                onUpdateStage={(appId, idx) => {
                  void handleUpdateAppStage(appId, idx);
                }}
                onEditVacancy={() => setActiveTab('admin-edit')}
                onToggleVacancyStatus={(id) => {
                  void handleToggleVacancyStatus(id);
                }}
                onDeleteVacancy={(id) => {
                  void handleDeleteVacancy(id);
                  setActiveTab('admin-apps');
                }}
                onPreviewVacancy={() => {
                  setPublicViewMode('detail');
                  setActiveTab('public');
                }}
                onManageExams={() => setActiveTab('admin-exams')}
                onUpdateExamSubmission={(appId, sub) => {
                  void handleUpdateExamSubmission(appId, sub);
                }}
                onReviewDocument={(appId, docId, status, comment) => {
                  void handleReviewCandidateDocument(appId, docId, status, comment);
                }}
              />
            )}

            {activeTab === 'admin-users' && canManageCompany && currentUser && (
              <AdminUsersList currentUser={currentUser} showToast={showToast} />
            )}

            {activeTab === 'admin-logs' && currentRole === 'admin' && (
              <AdminLogsView />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white text-slate-600 text-xs border-t border-slate-200 py-7 mt-14 w-full">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-6 min-w-0">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 min-w-0 text-center sm:text-left">
            <img
              src={BRAND_ASSETS.isotipo}
              alt={COMPANY_NAME_ENV}
              className="w-5 h-5 object-contain shrink-0"
            />
            <span className="font-extrabold text-slate-900">{COMPANY_NAME_ENV}</span>
            <span>• Portal de Reclutamiento y Selección</span>
          </div>
          <span className="text-slate-400">
            © {new Date().getFullYear()} {COMPANY_NAME_ENV}
          </span>
        </div>
      </footer>

      {/* Unified Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        initialMode={authInitialMode}
        initialResetToken={initialResetToken}
        onClose={() => {
          setIsAuthOpen(false);
          setInitialResetToken('');
          setPendingApplyAfterAuth(false);
        }}
        onLogin={async (user, { isNewCandidate }) => {
          const loadedProfile = await handleLoginUser(user);
          const shouldApply = pendingApplyAfterAuth;
          setPendingApplyAfterAuth(false);

          if (user.role === 'company' || user.role === 'admin') {
            setActiveTab('admin-apps');
            return;
          }

          setActiveTab('public');
          if (shouldApply && publicViewMode === 'detail' && selectedVacancy) {
            try {
              if (
                await refreshAndRouteToExistingApplication(
                  user.id,
                  selectedVacancy.id
                )
              ) {
                return;
              }
            } catch (error) {
              showToast(
                error instanceof Error
                  ? error.message
                  : 'No se pudo verificar tu postulación. Inténtalo nuevamente.'
              );
              return;
            }
            if (selectedVacancy.status === 'cerrada') {
              showToast('Esta convocatoria está cerrada y no acepta nuevas postulaciones.');
              return;
            }

            const profileIsReady =
              !isNewCandidate && isCandidateProfileComplete(loadedProfile);
            if (!profileIsReady) {
              openProfileModal('apply', true);
            } else {
              setIsWizardOpen(true);
            }
          } else if (isNewCandidate || !isCandidateProfileComplete(loadedProfile)) {
            openProfileModal('onboarding', false);
          }
        }}
      />

      {/* Candidate Profile Completion Modal */}
      {isAuthenticatedCandidate && currentUser && (
        <CandidateProfileModal
          isOpen={isProfileModalOpen}
          currentUser={currentUser}
          profile={candidateProfile}
          reason={profileModalReason}
          onClose={() => {
            setIsProfileModalOpen(false);
            setPendingApplyAfterProfile(false);
          }}
          onSaveProfile={async (input) => {
            try {
              await handleSaveCandidateProfile(input);
              setIsProfileModalOpen(false);
              const shouldApply = pendingApplyAfterProfile;
              setPendingApplyAfterProfile(false);
              if (shouldApply && selectedVacancy) {
                if (!currentUser) return;
                try {
                  if (
                    await refreshAndRouteToExistingApplication(
                      currentUser.id,
                      selectedVacancy.id
                    )
                  ) {
                    return;
                  }
                  if (selectedVacancy.status === 'cerrada') {
                    showToast('Esta convocatoria está cerrada y no acepta nuevas postulaciones.');
                    return;
                  }
                  setIsWizardOpen(true);
                } catch (err) {
                  showToast(
                    err instanceof Error
                      ? err.message
                      : 'No se pudo verificar tu postulación. Inténtalo nuevamente.'
                  );
                }
              }
            } catch (err) {
              showToast(
                err instanceof Error ? err.message : 'No se pudo guardar tu perfil.'
              );
            }
          }}
        />
      )}

      {/* Application Wizard Modal */}
      {selectedVacancy && isAuthenticatedCandidate && (
        <ApplicationWizardModal
          isOpen={isWizardOpen}
          onClose={() => setIsWizardOpen(false)}
          vacancy={selectedVacancy}
          currentUser={currentUser}
          savedProfile={candidateProfile}
          onSaveCandidateProfile={handleSaveCandidateProfile}
          onSubmitApplication={(app) => {
            void handleSubmitApplication(app);
          }}
        />
      )}
    </div>
  );
}
