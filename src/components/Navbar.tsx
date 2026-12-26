import React from 'react';
import { JobApplication, User, Vacancy } from '@/types/recruitment';
import { BRAND_ASSETS, COMPANY_NAME_ENV } from '@/features/recruitment/data/initialData';
import { getRoleLabel } from '@/services/authService';
import { CandidateNotifications } from '@/features/recruitment/components/candidate/CandidateNotifications';
import {
  LogIn,
  UserPlus,
  LogOut,
  PlusCircle,
  User as UserIcon,
  Users,
  AlertCircle,
  ScrollText,
} from 'lucide-react';

export type NavTab =
  | 'public'
  | 'admin-create'
  | 'admin-edit'
  | 'admin-exams'
  | 'admin-apps'
  | 'admin-users'
  | 'admin-logs';

interface NavbarProps {
  currentUser: User | null;
  candidateApplications?: JobApplication[];
  isProfileComplete?: boolean;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenProfile?: () => void;
  onLogout: () => void;
  vacancies: Vacancy[];
  selectedVacancyId: string;
  onSelectVacancy: (id: string) => void;
  onGoToPublicList?: () => void;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
}

const getUserInitials = (fullName: string): string => {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  candidateApplications = [],
  isProfileComplete = true,
  onOpenAuth,
  onOpenProfile,
  onLogout,
  vacancies,
  selectedVacancyId,
  onSelectVacancy,
  onGoToPublicList,
  activeTab,
  setActiveTab,
}) => {
  const isCompanyUser = Boolean(
    currentUser && (currentUser.role === 'company' || currentUser.role === 'admin')
  );
  const isAdminUser = Boolean(currentUser && currentUser.role === 'admin');
  const isCandidateUser = Boolean(currentUser && currentUser.role === 'candidate');
  const showCandidateNav = !isCompanyUser;

  return (
    <header className="sticky top-0 z-40 bg-[#f7f7f7] text-slate-800 border-b border-slate-200/80 shadow-sm w-full overflow-x-clip">
      <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-w-0">
        <div className="flex items-center justify-between h-15 sm:h-16 gap-3 sm:gap-4 min-w-0">
          {/* Corporate Logo */}
          <button
            type="button"
            onClick={() => {
              if (isCompanyUser) {
                setActiveTab('admin-apps');
              } else {
                setActiveTab('public');
                if (onGoToPublicList) onGoToPublicList();
              }
            }}
            className="flex items-center cursor-pointer shrink min-w-0 focus:outline-none bg-transparent"
            title={`${COMPANY_NAME_ENV} — Portal de Reclutamiento`}
          >
            <img
              src={BRAND_ASSETS.fullLogo}
              alt={COMPANY_NAME_ENV}
              referrerPolicy="no-referrer"
              className="h-7 sm:h-9 md:h-10 w-auto max-w-[100px] sm:max-w-[155px] md:max-w-[190px] object-contain"
            />
          </button>

          {/* Vacancy selector (only for public / candidate browsing on large screens) */}
          {showCandidateNav && vacancies.length > 0 && (
            <div className="hidden lg:flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs min-w-0 flex-1 max-w-xs">
              <span className="text-slate-500 font-semibold whitespace-nowrap hidden xl:inline shrink-0">
                Convocatoria:
              </span>
              <select
                value={selectedVacancyId}
                onChange={(e) => onSelectVacancy(e.target.value)}
                className="w-full min-w-0 bg-transparent text-red-700 font-bold focus:outline-none cursor-pointer truncate"
                title="Seleccionar convocatoria activa"
              >
                {vacancies.map((vac) => (
                  <option
                    key={vac.id}
                    value={vac.id}
                    className="bg-white text-slate-800 font-medium"
                  >
                    {vac.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Right Navigation & Session Controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            {/* Public / Candidate links */}
            {showCandidateNav && (
              <nav className="hidden md:flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('public');
                    if (onGoToPublicList) onGoToPublicList();
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'public'
                      ? 'text-[#D60000] underline underline-offset-4'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Convocatorias
                </button>

                {isCandidateUser && onOpenProfile && (
                  <button
                    type="button"
                    onClick={onOpenProfile}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:text-[#D60000] hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0 border border-transparent hover:border-slate-200"
                    title={
                      isProfileComplete
                        ? 'Ver o editar mi perfil de postulante'
                        : 'Tu perfil está incompleto'
                    }
                  >
                    {isProfileComplete ? (
                      <UserIcon className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-[#D60000] shrink-0" />
                    )}
                    <span>Mi perfil</span>
                  </button>
                )}
              </nav>
            )}

            {/* Company / Admin navigation (no free switcher to Candidate) */}
            {isCompanyUser && (
              <nav className="hidden md:flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('admin-apps')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'admin-apps' || activeTab === 'admin-exams' || activeTab === 'admin-edit'
                      ? 'bg-red-50 text-[#D60000] border border-red-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  Postulaciones
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('admin-create')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'admin-create'
                      ? 'bg-red-50 text-[#D60000] border border-red-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Crear oferta</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('admin-users')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'admin-users'
                      ? 'bg-red-50 text-[#D60000] border border-red-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>Usuarios</span>
                </button>
                {isAdminUser && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('admin-logs')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      activeTab === 'admin-logs'
                        ? 'bg-red-50 text-[#D60000] border border-red-200'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    <ScrollText className="w-3.5 h-3.5 shrink-0" />
                    <span>Logs</span>
                  </button>
                )}
              </nav>
            )}

            {/* Auth state */}
            {currentUser ? (
              <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-slate-200 shrink-0 min-w-0">
                {isCandidateUser && (
                  <CandidateNotifications
                    key={currentUser.id || currentUser.email}
                    userId={currentUser.id || currentUser.email}
                    applications={candidateApplications}
                    vacancies={vacancies}
                  />
                )}
                <div
                  className="flex items-center gap-2 min-w-0"
                  title={`${currentUser.fullName} — ${getRoleLabel(currentUser.role)}`}
                >
                  <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-red-50 border border-red-200 text-[#D60000] text-[11px] font-extrabold flex items-center justify-center shrink-0">
                    {getUserInitials(currentUser.fullName)}
                  </span>
                  <div className="hidden sm:block text-left leading-tight min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate max-w-[120px] lg:max-w-[160px] whitespace-nowrap">
                      {currentUser.fullName}
                    </div>
                    <div className="text-[10px] font-semibold text-[#D60000] whitespace-nowrap">
                      {getRoleLabel(currentUser.role)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onLogout}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-white hover:bg-red-50 text-slate-700 hover:text-[#D60000] border border-slate-200 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="Cerrar sesión"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Cerrar sesión</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                  <span>Registrarse</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#D60000] hover:bg-red-700 text-white transition-colors cursor-pointer shadow-xs whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                  <span>Iniciar sesión</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Adaptive secondary row for smaller viewports */}
        <div
          className={`${
            showCandidateNav ? 'lg:hidden' : 'md:hidden'
          } pb-3 pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5 min-w-0`}
        >
          {showCandidateNav && (
            <>
              <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs flex-1 min-w-[160px] max-w-md">
                <span className="text-slate-500 font-semibold whitespace-nowrap shrink-0">
                  Convocatoria:
                </span>
                <select
                  value={selectedVacancyId}
                  onChange={(e) => onSelectVacancy(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-red-700 font-bold focus:outline-none cursor-pointer truncate"
                >
                  {vacancies.map((vac) => (
                    <option
                      key={vac.id}
                      value={vac.id}
                      className="bg-white text-slate-800 font-medium"
                    >
                      {vac.title}
                    </option>
                  ))}
                </select>
              </div>

              {isCandidateUser && onOpenProfile && (
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="md:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-slate-200 text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isProfileComplete ? (
                    <UserIcon className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-[#D60000] shrink-0" />
                  )}
                  <span>Mi perfil</span>
                </button>
              )}
            </>
          )}

          {isCompanyUser && (
            <div className="flex flex-wrap items-center gap-2 w-full min-w-0">
              <button
                type="button"
                onClick={() => setActiveTab('admin-apps')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'admin-apps' || activeTab === 'admin-exams' || activeTab === 'admin-edit'
                    ? 'bg-red-50 text-[#D60000] border border-red-200'
                    : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
                }`}
              >
                Postulaciones
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('admin-create')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'admin-create'
                    ? 'bg-red-50 text-[#D60000] border border-red-200'
                    : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Crear oferta</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('admin-users')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'admin-users'
                    ? 'bg-red-50 text-[#D60000] border border-red-200'
                    : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span>Usuarios</span>
              </button>
              {isAdminUser && (
                <button
                  type="button"
                  onClick={() => setActiveTab('admin-logs')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'admin-logs'
                      ? 'bg-red-50 text-[#D60000] border border-red-200'
                      : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
                  }`}
                >
                  <ScrollText className="w-3.5 h-3.5 shrink-0" />
                  <span>Logs</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
