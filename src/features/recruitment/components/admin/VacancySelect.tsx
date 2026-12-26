import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Vacancy } from '@/types/recruitment';
import { Check, ChevronDown, Search } from 'lucide-react';

interface VacancySelectProps {
  vacancies: Vacancy[];
  selectedVacancyId: string;
  onSelectVacancy: (vacancyId: string) => void;
  label?: string;
  className?: string;
}

const getVacancyStatusBadge = (
  status: Vacancy['status']
): { label: string; className: string } => {
  if (status === 'activa') {
    return {
      label: 'Activa',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  if (status === 'borrador') {
    return {
      label: 'Borrador',
      className: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }
  return {
    label: 'Cerrada',
    className: 'bg-slate-100 text-slate-600 border-slate-300',
  };
};

export const VacancySelect: React.FC<VacancySelectProps> = ({
  vacancies,
  selectedVacancyId,
  onSelectVacancy,
  label = 'Seleccionar Convocatoria',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const selectedVacancy =
    vacancies.find((v) => v.id === selectedVacancyId) || vacancies[0] || null;
  const showSearch = vacancies.length > 6;

  const filteredVacancies = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return vacancies;
    return vacancies.filter(
      (vac) =>
        vac.title.toLowerCase().includes(term) ||
        (vac.area && vac.area.toLowerCase().includes(term))
    );
  }, [vacancies, searchTerm]);

  const selectedBadge = selectedVacancy
    ? getVacancyStatusBadge(selectedVacancy.status)
    : null;

  return (
    <div ref={containerRef} className={`relative w-full min-w-0 ${className}`}>
      {label && (
        <span className="block text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-1.5">
          {label}
        </span>
      )}

      <button
        type="button"
        onClick={() =>
          setIsOpen((prev) => {
            if (prev) setSearchTerm('');
            return !prev;
          })
        }
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-3 rounded-xl border bg-white shadow-sm transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/20 focus-visible:border-red-400 ${
          isOpen
            ? 'border-red-400 ring-2 ring-red-500/20'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <span className="text-left text-sm whitespace-normal break-words leading-snug font-semibold text-slate-900 flex-1 min-w-0">
          {selectedVacancy ? selectedVacancy.title : 'Seleccionar convocatoria'}
        </span>

        <span className="flex items-center gap-2 shrink-0">
          {selectedBadge && (
            <span
              className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${selectedBadge.className}`}
            >
              {selectedBadge.label}
            </span>
          )}
          <ChevronDown
            className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute left-0 right-0 top-full mt-2 z-50 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
        >
          {showSearch && (
            <div className="sticky top-0 z-10 bg-white pb-1.5 mb-1 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filtrar convocatoria..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-400 focus:bg-white"
                  autoFocus
                />
              </div>
            </div>
          )}

          {filteredVacancies.length === 0 ? (
            <div className="px-3.5 py-4 text-center text-xs text-slate-500">
              No se encontraron convocatorias.
            </div>
          ) : (
            <div className="space-y-0.5">
              {filteredVacancies.map((vac) => {
                const isSelected = vac.id === selectedVacancy?.id;
                const badge = getVacancyStatusBadge(vac.status);
                return (
                  <button
                    key={vac.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onSelectVacancy(vac.id);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                    className={`w-full flex items-start justify-between gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm transition cursor-pointer ${
                      isSelected
                        ? 'bg-red-50/80 text-red-800 font-semibold'
                        : 'text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <span className="whitespace-normal break-words leading-snug flex-1 min-w-0">
                      {vac.title}
                    </span>

                    <span className="flex items-center gap-2 shrink-0 mt-0.5">
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      {isSelected && (
                        <Check
                          className="w-4 h-4 text-red-600 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
