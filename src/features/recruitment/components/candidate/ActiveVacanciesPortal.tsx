import React, { useState } from 'react';
import { Vacancy, JobApplication, User } from '@/types/recruitment';
import { BRAND_ASSETS, COMPANY_NAME_ENV } from '@/features/recruitment/data/initialData';
import {
  Briefcase,
  MapPin,
  ChevronRight,
  Search,
  CheckCircle2,
  Building2,
  ClipboardList,
  AlertTriangle,
} from 'lucide-react';

interface ActiveVacanciesPortalProps {
  vacancies: Vacancy[];
  applications: JobApplication[];
  currentUser: User | null;
  onSelectVacancyDetail: (vacancyId: string) => void;
}

const WORK_TYPE_FILTERS = ['Todas', 'Presencial', 'Híbrido', 'Remoto'] as const;

export const ActiveVacanciesPortal: React.FC<ActiveVacanciesPortalProps> = ({
  vacancies,
  applications,
  currentUser,
  onSelectVacancyDetail,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [workTypeFilter, setWorkTypeFilter] = useState<(typeof WORK_TYPE_FILTERS)[number]>('Todas');

  const activeVacancies = vacancies.filter((v) => v.status === 'activa');

  const filteredVacancies = activeVacancies.filter((v) => {
    const matchesWorkType = workTypeFilter === 'Todas' || v.workType === workTypeFilter;
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !term ||
      v.title.toLowerCase().includes(term) ||
      v.area.toLowerCase().includes(term) ||
      v.location.toLowerCase().includes(term);
    return matchesWorkType && matchesSearch;
  });

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 animate-fade-in min-w-0">
      {/* Portal Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 lg:p-10 shadow-sm border border-slate-200 relative overflow-hidden min-w-0">
        <div className="absolute top-0 inset-x-0 h-1.5 bg-[#D60000]" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6 min-w-0">
          <div className="space-y-3 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full bg-[#D60000] text-white text-[11px] font-extrabold uppercase tracking-wider">
                Convocatorias Activas
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold">
                {activeVacancies.length} {activeVacancies.length === 1 ? 'convocatoria disponible' : 'convocatorias disponibles'}
              </span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight break-words">
              Oportunidades Laborales en {COMPANY_NAME_ENV}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed break-words">
              Explora nuestras convocatorias vigentes, revisa los requisitos y etapas del proceso, y postula en línea de forma directa.
            </p>
          </div>

          <div className="hidden sm:flex items-center gap-3.5 bg-slate-50 border border-slate-200 rounded-2xl p-4 shrink-0">
            <img
              src={BRAND_ASSETS.isotipo}
              alt={COMPANY_NAME_ENV}
              className="w-10 h-10 rounded-xl object-contain bg-white border border-slate-200 p-1 shrink-0"
            />
            <div className="text-left">
              <div className="text-xs font-extrabold text-slate-900">{COMPANY_NAME_ENV}</div>
              <div className="text-[11px] text-slate-500 font-medium">Portal de Talento</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Modality Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 min-w-0">
        <div className="relative w-full md:max-w-sm min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por puesto, área o ubicación..."
            className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {WORK_TYPE_FILTERS.map((wt) => (
            <button
              key={wt}
              type="button"
              onClick={() => setWorkTypeFilter(wt)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                workTypeFilter === wt
                  ? 'bg-[#D60000] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {wt}
            </button>
          ))}
        </div>
      </div>

      {/* Active Vacancies Cards */}
      {filteredVacancies.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 sm:p-14 text-center space-y-3 shadow-sm min-w-0">
          <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="text-base font-extrabold text-slate-800">
            No hay convocatorias activas que coincidan con tu búsqueda
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {activeVacancies.length === 0
              ? 'Actualmente no contamos con vacantes abiertas. Vuelve a revisar pronto.'
              : 'Prueba limpiando los filtros o buscando con otro término.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 min-w-0">
          {filteredVacancies.map((vac) => {
            const candidateApp = currentUser
              ? applications.find((a) => a.vacancyId === vac.id && a.candidateId === currentUser.id)
              : undefined;
            const visibleExamsCount =
              vac.examAccessMode === 'admin_enabled_only'
                ? (vac.exams || []).filter((e) => e.isEnabled !== false).length
                : (vac.exams || []).length;

            return (
              <article
                key={vac.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-red-200 transition-all flex flex-col justify-between overflow-hidden min-w-0"
              >
                <div>
                  <div className="h-1 bg-[#D60000]" />
                  <div className="p-6 space-y-4 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2.5 min-w-0">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                        Activa
                      </span>
                      {candidateApp && (
                        candidateApp.status === 'Descartado' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D60000] text-white text-[10px] font-bold shrink-0">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>Proceso finalizado • Descartado</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shrink-0">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>Postulado • {candidateApp.status}</span>
                          </span>
                        )
                      )}
                    </div>

                    <div className="space-y-2 min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 min-w-0">
                        <Building2 className="w-3.5 h-3.5 text-[#D60000] shrink-0" />
                        <span className="truncate">{vac.area}</span>
                      </div>
                      <h2 className="text-base font-extrabold text-slate-900 leading-snug break-words">
                        {vac.title}
                      </h2>
                    </div>

                    <div className="space-y-2 text-xs text-slate-600 font-medium pt-3 border-t border-slate-100 min-w-0">
                      <div className="flex items-start gap-2 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-[#D60000] shrink-0 mt-0.5" />
                        <span className="break-words min-w-0">{vac.location}</span>
                      </div>
                      <div className="flex items-center gap-2 min-w-0">
                        <Briefcase className="w-3.5 h-3.5 text-[#D60000] shrink-0" />
                        <span className="truncate">
                          {vac.workType} • {vac.contractType}
                        </span>
                      </div>
                      {visibleExamsCount > 0 && (
                        <div className="flex items-center gap-2 min-w-0 text-[11px] text-slate-500">
                          <ClipboardList className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{visibleExamsCount} evaluación(es) configurada(s)</span>
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 break-words">
                      {vac.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2">
                  <button
                    type="button"
                    onClick={() => onSelectVacancyDetail(vac.id)}
                    className="w-full py-3 px-4 rounded-xl font-extrabold text-xs bg-[#D60000] hover:bg-red-700 text-white shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Ver detalle y postular</span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
