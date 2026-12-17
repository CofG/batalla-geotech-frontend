import React from 'react';
import { Vacancy } from '@/types/recruitment';
import { StepTwoState } from '@/features/recruitment/components/admin/vacancy-creator/vacancyFormUtils';
import { Sliders, Plus, Trash2, AlertCircle, CheckCircle2, Sparkles, Lock, ArrowUp, ArrowDown } from 'lucide-react';

interface VacancyStepTwoProps {
  mode: 'create' | 'edit';
  vacancyId: string;
  state: StepTwoState;
  showErrors: boolean;
  pendingDuplicateVacancy: Vacancy | null;
  onPatch: (patch: Partial<StepTwoState>) => void;
  onBackToStep1: () => void;
  onCancelDuplicate: () => void;
  onConfirmDuplicate: (vacancy: Vacancy) => void;
}

export const VacancyStepTwo: React.FC<VacancyStepTwoProps> = ({
  mode,
  vacancyId,
  state,
  showErrors,
  pendingDuplicateVacancy,
  onPatch,
  onBackToStep1,
  onCancelDuplicate,
  onConfirmDuplicate,
}) => {
  const handleAddStage = () => {
    if (!state.newStageText.trim()) return;
    onPatch({ extraStages: [...state.extraStages, state.newStageText.trim()], newStageText: '' });
  };

  const handleMoveStage = (idx: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= state.extraStages.length) return;
    const next = [...state.extraStages];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onPatch({ extraStages: next });
  };

  const handleAddMeasurement = () => {
    if (!state.newSkillName.trim()) return;
    onPatch({
      measurementRequirements: [
        ...state.measurementRequirements,
        {
          id: 'req-dyn-' + Date.now(),
          vacancyId,
          skillName: state.newSkillName.trim(),
          category: state.newSkillCategory,
          description: state.newSkillDesc.trim(),
          minScoreExpected: state.newSkillExpected,
          isMandatory: state.newSkillMandatory,
        },
      ],
      newSkillName: '',
      newSkillDesc: '',
      newSkillExpected: 3,
      newSkillMandatory: true,
    });
  };

  return (
    <div className="space-y-6 sm:space-y-7 animate-fade-in">
      <div className="bg-red-50 border border-red-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
        <Sliders className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <div className="text-xs text-red-950 leading-relaxed">
          <strong>Paso 2: Requisitos, Etapas y Filtros Técnicos (0-5):</strong> Define los requisitos del candidato, las etapas de selección y los criterios de autoevaluación técnica.
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
          Requisitos del Candidato (Un requisito por línea) <span className="text-red-500">*</span>
        </label>
        <textarea
          rows={4}
          required
          value={state.requirementsText}
          onChange={(e) => onPatch({ requirementsText: e.target.value })}
          placeholder={'Ej.\nTitulado/a en Ingeniería de Sistemas o afines.\nMínimo 2 años de experiencia en proyectos similares.\nManejo de Excel avanzado y SQL.'}
          className={`w-full p-3.5 bg-slate-50 border rounded-xl text-slate-900 focus:ring-2 focus:ring-red-500 focus:bg-white font-mono text-xs ${showErrors && !state.requirementsText.trim() ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-300'}`}
        />
      </div>

      {/* Etapas */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-red-600" />
            <span>Etapas del Proceso de Selección ({state.baseStages.length + state.extraStages.length})</span>
          </h3>
          <p className="text-[11px] text-slate-500">
            Las 2 primeras etapas son base (puedes editar su descripción, pero no eliminarlas ni reordenarlas). Agrega, edita u ordena las etapas posteriores desde la Etapa 3.
          </p>
        </div>

        <div className="space-y-2.5">
          {state.baseStages.map((baseStage, idx) => (
            <div key={idx} className="bg-white border border-slate-300 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <span className="px-2.5 py-1 rounded-lg bg-slate-700 text-white text-[10px] font-extrabold shrink-0">Etapa {idx + 1}</span>
                <input
                  type="text"
                  value={baseStage}
                  onChange={(e) => onPatch({ baseStages: idx === 0 ? [e.target.value, state.baseStages[1]] : [state.baseStages[0], e.target.value] })}
                  placeholder={`Nombre de la etapa ${idx + 1}...`}
                  className={`flex-1 px-3 py-2 text-xs font-semibold rounded-lg border focus:outline-none focus:ring-2 focus:ring-red-500 ${showErrors && !baseStage.trim() ? 'border-red-500 bg-red-50' : 'border-slate-200 bg-slate-50 focus:bg-white'}`}
                />
              </div>
              <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                <Lock className="w-3 h-3" /><span>Etapa base</span>
              </span>
            </div>
          ))}

          {state.extraStages.length === 0 ? (
            <p className="text-xs text-slate-500 italic bg-white p-4 rounded-xl border border-dashed border-slate-300">
              Solo se muestran las 2 etapas base. Agrega abajo la Etapa 3 en adelante si el puesto incluye evaluaciones o entrevistas.
            </p>
          ) : (
            state.extraStages.map((stage, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <span className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 text-[10px] font-extrabold shrink-0">Etapa {idx + 3}</span>
                  <input
                    type="text"
                    value={stage}
                    onChange={(e) => onPatch({ extraStages: state.extraStages.map((s, i) => (i === idx ? e.target.value : s)) })}
                    placeholder={`Nombre de la etapa ${idx + 3}...`}
                    className={`flex-1 px-3 py-2 text-xs font-semibold rounded-lg border focus:outline-none focus:ring-2 focus:ring-red-500 ${showErrors && !stage.trim() ? 'border-red-500 bg-red-50' : 'border-slate-200 bg-slate-50 focus:bg-white'}`}
                  />
                </div>
                <div className="flex items-center justify-end gap-1.5 shrink-0">
                  <button type="button" onClick={() => handleMoveStage(idx, 'up')} disabled={idx === 0} className={`p-2 rounded-lg border text-xs transition-colors ${idx === 0 ? 'border-slate-100 text-slate-300 cursor-not-allowed' : 'border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer'}`} title="Subir etapa"><ArrowUp className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => handleMoveStage(idx, 'down')} disabled={idx === state.extraStages.length - 1} className={`p-2 rounded-lg border text-xs transition-colors ${idx === state.extraStages.length - 1 ? 'border-slate-100 text-slate-300 cursor-not-allowed' : 'border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer'}`} title="Bajar etapa"><ArrowDown className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => onPatch({ extraStages: state.extraStages.filter((_, i) => i !== idx) })} className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer" title="Eliminar etapa"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            value={state.newStageText}
            onChange={(e) => onPatch({ newStageText: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddStage(); } }}
            placeholder={`Agregar Etapa ${state.extraStages.length + 3} (Ej. Evaluación técnica, Entrevista con Líder TI...)`}
            className="flex-1 px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <button type="button" onClick={handleAddStage} className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
            <Plus className="w-4 h-4" /><span>Agregar Etapa</span>
          </button>
        </div>
      </div>

      {/* Add Filter Block */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
          <Plus className="w-4 h-4 text-red-600" /><span>Agregar Nuevo Bloque de Medición / Habilidad</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1.5">Habilidad / Tecnología (Ej. Python, SQL, Office, MapInfo)</label>
            <input type="text" value={state.newSkillName} onChange={(e) => onPatch({ newSkillName: e.target.value })} placeholder="Nombre de la tecnología o competencia" className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-red-500" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1.5">Categoría</label>
            <select value={state.newSkillCategory} onChange={(e) => onPatch({ newSkillCategory: e.target.value as StepTwoState['newSkillCategory'] })} className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs">
              <option value="tecnica">Técnica / Conocimiento</option>
              <option value="herramienta">Herramienta / Software</option>
              <option value="idioma">Idioma</option>
              <option value="blanda">Habilidad Blanda</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1.5">Puntaje Mínimo Esperado (0-5)</label>
            <select value={state.newSkillExpected} onChange={(e) => onPatch({ newSkillExpected: Number(e.target.value) })} className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-red-600">
              <option value={0}>0 - No requerido</option><option value={1}>1 - Básico</option><option value={2}>2 - Elemental</option>
              <option value={3}>3 - Intermedio</option><option value={4}>4 - Avanzado</option><option value={5}>5 - Experto</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1.5">Descripción / Indicador específico de evaluación</label>
            <input type="text" value={state.newSkillDesc} onChange={(e) => onPatch({ newSkillDesc: e.target.value })} placeholder="Ej. Uso de tablas dinámicas y PowerQuery" className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-xs" />
          </div>
          <div className="flex items-end">
            <label className="w-full py-2 px-3.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={state.newSkillMandatory} onChange={(e) => onPatch({ newSkillMandatory: e.target.checked })} className="accent-red-600" />
              <span>Criterio obligatorio</span>
            </label>
          </div>
          <div className="flex items-end">
            <button type="button" onClick={handleAddMeasurement} className="w-full py-2 px-3.5 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-500 text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow">
              <Plus className="w-4 h-4" /><span>Agregar Criterio</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Measurement Filters */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">Criterios de Evaluación Configurados ({state.measurementRequirements.length})</h3>
          <span className="text-[11px] text-slate-500 font-medium">Haz clic en un número (0–5) para ajustar el puntaje esperado</span>
        </div>
        {state.measurementRequirements.length === 0 ? (
          <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-xl px-4">
            <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs text-slate-500 font-semibold">No has agregado filtros de medición técnica. Agrega al menos uno para evaluar a los postulantes.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.measurementRequirements.map((req, idx) => (
              <div key={req.id} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm hover:border-red-300 transition-all space-y-3 relative">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">{req.category}</span>
                      <button
                        type="button"
                        onClick={() => onPatch({ measurementRequirements: state.measurementRequirements.map((r) => (r.id === req.id ? { ...r, isMandatory: !r.isMandatory } : r)) })}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${req.isMandatory ? 'bg-red-50 text-red-700 border-red-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}
                      >
                        {req.isMandatory ? 'Obligatorio' : 'Deseable'}
                      </button>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">{idx + 1}. {req.skillName}</h4>
                    {req.description && <p className="text-xs text-slate-500">{req.description}</p>}
                  </div>
                  <button type="button" onClick={() => onPatch({ measurementRequirements: state.measurementRequirements.filter((r) => r.id !== req.id) })} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer shrink-0" title="Eliminar filtro">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                  <div className="flex justify-between items-center text-[10px] text-slate-500 mb-2">
                    <span>Puntaje mínimo esperado:</span>
                    <span className="font-bold text-red-600">Esperado: {req.minScoreExpected} / 5</span>
                  </div>
                  <div className="flex items-center gap-1.5 justify-between">
                    {[0, 1, 2, 3, 4, 5].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => onPatch({ measurementRequirements: state.measurementRequirements.map((r) => (r.id === req.id ? { ...r, minScoreExpected: val } : r)) })}
                        className={`w-8 h-8 rounded-lg font-bold flex items-center justify-center text-xs border cursor-pointer transition-colors ${val === req.minScoreExpected ? 'bg-red-600 text-white border-red-700 font-black' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {pendingDuplicateVacancy && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 text-xs text-amber-950">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <strong className="block font-extrabold">Convocatoria activa duplicada detectada</strong>
              <span>Ya existe una convocatoria activa con el título <strong>"{pendingDuplicateVacancy.title}"</strong>. ¿Deseas publicarla de todas formas?</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button type="button" onClick={onCancelDuplicate} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 cursor-pointer">Cambiar título</button>
            <button type="button" onClick={() => onConfirmDuplicate(pendingDuplicateVacancy)} className="px-4 py-2 rounded-xl text-xs font-extrabold bg-red-600 hover:bg-red-500 text-white cursor-pointer shadow">Sí, publicar igual</button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-slate-200">
        <button type="button" onClick={onBackToStep1} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">
          ← Volver a Datos de la Oferta (Paso 1)
        </button>
        <button type="submit" className="px-8 py-3 rounded-xl text-sm font-extrabold bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-xl flex items-center gap-2 cursor-pointer transition-all hover:scale-[1.02]">
          <CheckCircle2 className="w-5 h-5" />
          <span>{mode === 'edit' ? 'Guardar Cambios de Convocatoria' : 'Publicar Oferta Laboral'}</span>
        </button>
      </div>
    </div>
  );
};
