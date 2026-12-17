import React from 'react';
import { DEFAULT_ABOUT_COMPANY, DEFAULT_ABOUT_COMPANY_IMAGE, COMPANY_NAME_ENV } from '@/features/recruitment/data/initialData';
import { StepOneState } from '@/features/recruitment/components/admin/vacancy-creator/vacancyFormUtils';
import { Building2, FileText, Trash2, Plus, RotateCcw, Upload, Image as ImageIcon, AlertCircle, Sliders } from 'lucide-react';

interface VacancyStepOneProps {
  state: StepOneState;
  showErrors: boolean;
  isStep1Valid: boolean;
  onPatch: (patch: Partial<StepOneState>) => void;
  onUploadAboutImage: (file: File) => void;
  onCancel?: () => void;
  onGoToStep2: () => void;
}

export const VacancyStepOne: React.FC<VacancyStepOneProps> = ({
  state,
  showErrors,
  isStep1Valid,
  onPatch,
  onUploadAboutImage,
  onCancel,
  onGoToStep2,
}) => {
  const errClass = (invalid: boolean) => (showErrors && invalid ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-300');
  const handleAddDoc = () => {
    if (!state.newDocName.trim()) return;
    onPatch({
      requiredDocuments: [...state.requiredDocuments, { id: 'doc-' + Date.now(), name: state.newDocName.trim(), isMandatory: state.newDocMandatory }],
      newDocName: '',
      newDocMandatory: true,
    });
  };

  return (
    <div className="space-y-6 sm:space-y-7 animate-fade-in">
      <div className="bg-slate-50 text-slate-900 border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3.5">
        <div className="flex items-start gap-3.5">
          <span className="p-2.5 rounded-xl bg-red-50 text-[#D60000] border border-red-200 shrink-0"><Building2 className="w-4 h-4" /></span>
          <div className="text-xs text-slate-600 space-y-0.5">
            <strong className="text-slate-900 block">Paso 1: Información General y Documentación</strong>
            <span>Completa los campos obligatorios (*) y ajusta los documentos requeridos antes de pasar al Paso 2.</span>
          </div>
        </div>
        <span className={`shrink-0 px-3 py-1 rounded-lg text-[10px] font-extrabold uppercase border ${isStep1Valid ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-[#D60000] border-red-200'}`}>
          {isStep1Valid ? 'Paso 1 Completo' : 'Incompleto'}
        </span>
      </div>

      {/* General Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Nombre del Puesto / Posición <span className="text-red-500">*</span></label>
          <input type="text" required value={state.title} onChange={(e) => onPatch({ title: e.target.value })} placeholder="Ej. Analista de Redes y Telecomunicaciones" className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white ${errClass(!state.title.trim())}`} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Nombre de la Empresa <span className="text-red-500">*</span></label>
          <input type="text" required value={state.companyName} onChange={(e) => onPatch({ companyName: e.target.value })} placeholder={`Ej. ${COMPANY_NAME_ENV}`} className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white ${errClass(!state.companyName.trim())}`} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Área / Organización <span className="text-red-500">*</span></label>
          <input type="text" required value={state.area} onChange={(e) => onPatch({ area: e.target.value })} placeholder="Ej. Gerencia de Tecnología e Infraestructura" className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-red-500 focus:bg-white ${errClass(!state.area.trim())}`} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Ubicación <span className="text-red-500">*</span></label>
          <input type="text" required value={state.location} onChange={(e) => onPatch({ location: e.target.value })} placeholder="Ej. Lima, Perú (Sede Central)" className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-red-500 focus:bg-white ${errClass(!state.location.trim())}`} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Modalidad</label>
          <select value={state.workType} onChange={(e) => onPatch({ workType: e.target.value as StepOneState['workType'] })} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-red-500 focus:bg-white">
            <option value="Híbrido">Híbrido</option>
            <option value="Presencial">Presencial</option>
            <option value="Remoto">Remoto</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Tipo de Contrato</label>
          <select value={state.contractType} onChange={(e) => onPatch({ contractType: e.target.value as StepOneState['contractType'] })} className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-red-500 focus:bg-white">
            <option value="Tiempo Completo">Tiempo Completo</option>
            <option value="Medio Tiempo">Medio Tiempo</option>
            <option value="Proyecto">Por Proyecto</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Oferta / Descripción del Rol <span className="text-red-500">*</span></label>
        <textarea rows={3} required value={state.description} onChange={(e) => onPatch({ description: e.target.value })} placeholder="Describe el propósito del cargo, responsabilidades principales y alcance del puesto..." className={`w-full p-3.5 bg-slate-50 border rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-red-500 focus:bg-white ${errClass(!state.description.trim())}`} />
      </div>

      {/* Documentación Requerida */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <FileText className="w-4 h-4 text-red-600" />
            <span>Documentación Requerida al Postulante ({state.requiredDocuments.length})</span>
          </h3>
          <p className="text-[11px] text-slate-500">Edita, agrega o marca como obligatorio/opcional los documentos solicitados en esta convocatoria.</p>
        </div>
        <div className="space-y-2.5">
          {state.requiredDocuments.length === 0 ? (
            <p className="text-xs text-slate-500 italic bg-white p-4 rounded-xl border border-dashed border-slate-300">No se solicitarán documentos adicionales. Agrega uno abajo si lo requieres.</p>
          ) : (
            state.requiredDocuments.map((doc) => (
              <div key={doc.id} className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
                <input
                  type="text"
                  value={doc.name}
                  onChange={(e) => onPatch({ requiredDocuments: state.requiredDocuments.map((d) => (d.id === doc.id ? { ...d, name: e.target.value } : d)) })}
                  placeholder="Nombre del documento requerido..."
                  className={`flex-1 px-3 py-2 text-xs font-semibold rounded-lg border focus:outline-none focus:ring-2 focus:ring-red-500 ${showErrors && !doc.name.trim() ? 'border-red-500 bg-red-50' : 'border-slate-200 bg-slate-50 focus:bg-white'}`}
                />
                <div className="flex items-center justify-between sm:justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => onPatch({ requiredDocuments: state.requiredDocuments.map((d) => (d.id === doc.id ? { ...d, isMandatory: !d.isMandatory } : d)) })}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${doc.isMandatory ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100' : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'}`}
                  >
                    {doc.isMandatory ? 'Obligatorio' : 'Opcional'}
                  </button>
                  <button type="button" onClick={() => onPatch({ requiredDocuments: state.requiredDocuments.filter((d) => d.id !== doc.id) })} className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer" title="Eliminar documento">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            value={state.newDocName}
            onChange={(e) => onPatch({ newDocName: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddDoc(); } }}
            placeholder="Nuevo documento (Ej. Portafolio, Certificado de antecedentes...)"
            className="flex-1 px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <label className="flex items-center gap-2 px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={state.newDocMandatory} onChange={(e) => onPatch({ newDocMandatory: e.target.checked })} className="accent-red-600" />
            <span>Obligatorio</span>
          </label>
          <button type="button" onClick={handleAddDoc} className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center gap-1.5 cursor-pointer">
            <Plus className="w-4 h-4" /><span>Agregar</span>
          </button>
        </div>
      </div>

      {/* Sobre Nosotros */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">Sobre Nosotros (Empresa e Imagen Institucional)</label>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => onPatch({ aboutCompany: DEFAULT_ABOUT_COMPANY })} disabled={state.aboutCompany === DEFAULT_ABOUT_COMPANY} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border transition-colors ${state.aboutCompany === DEFAULT_ABOUT_COMPANY ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-default' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 cursor-pointer'}`}>
              <RotateCcw className="w-3 h-3" /><span>Restaurar texto</span>
            </button>
            <button type="button" onClick={() => onPatch({ aboutCompanyImage: DEFAULT_ABOUT_COMPANY_IMAGE, aboutImagePreviewError: false })} disabled={state.aboutCompanyImage === DEFAULT_ABOUT_COMPANY_IMAGE} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border transition-colors ${state.aboutCompanyImage === DEFAULT_ABOUT_COMPANY_IMAGE ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-default' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 cursor-pointer'}`}>
              <RotateCcw className="w-3 h-3" /><span>Restaurar imagen</span>
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-7 space-y-3">
            <textarea rows={5} value={state.aboutCompany} onChange={(e) => onPatch({ aboutCompany: e.target.value })} placeholder="Breve reseña institucional de la empresa, cultura y propósito..." className="w-full p-3.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-red-500 leading-relaxed" />
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider">URL o Imagen Corporativa (Sobre Nosotros)</label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input type="text" value={state.aboutCompanyImage} onChange={(e) => onPatch({ aboutCompanyImage: e.target.value, aboutImagePreviewError: false })} placeholder={DEFAULT_ABOUT_COMPANY_IMAGE} className="flex-1 px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-700 focus:ring-2 focus:ring-red-500" />
                <label className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5 text-[#D60000]" /><span>Subir imagen</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onUploadAboutImage(f); }} />
                </label>
              </div>
            </div>
          </div>
          <div className="md:col-span-5">
            <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2 flex items-center gap-1.5"><ImageIcon className="w-3.5 h-3.5 text-[#D60000]" /><span>Vista previa de imagen</span></div>
            {!state.aboutImagePreviewError && state.aboutCompanyImage ? (
              <div className="h-44 rounded-2xl overflow-hidden border border-slate-200 bg-white">
                <img src={state.aboutCompanyImage} alt="Vista previa Sobre Nosotros" className="w-full h-full object-cover" referrerPolicy="no-referrer" onError={() => onPatch({ aboutImagePreviewError: true })} />
              </div>
            ) : (
              <div className="h-44 rounded-2xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center p-4 text-center text-xs text-slate-500">
                <ImageIcon className="w-6 h-6 text-slate-300 mb-1.5" /><span>Sin vista previa disponible</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Beneficios */}
      <div>
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Beneficios Ofrecidos (Un beneficio por línea)</label>
        <textarea rows={3} value={state.benefitsText} onChange={(e) => onPatch({ benefitsText: e.target.value })} placeholder={'Ej.\nIngreso a planilla desde el primer día.\nSeguro de salud EPS.\nCapacitaciones continuas.'} className="w-full p-3.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-red-500 focus:bg-white font-mono text-xs" />
      </div>

      <div className="flex flex-wrap justify-between items-center gap-4 pt-5 border-t border-slate-200">
        <div>{!isStep1Valid && <span className="text-xs font-semibold text-red-600 flex items-center gap-1.5"><AlertCircle className="w-4 h-4 shrink-0" />Completa los campos obligatorios (*) para desbloquear el Paso 2</span>}</div>
        <div className="flex flex-wrap items-center gap-3">
          {onCancel && <button type="button" onClick={onCancel} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Cancelar</button>}
          <button type="button" onClick={onGoToStep2} className={`px-6 py-3 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all ${isStep1Valid ? 'bg-red-600 hover:bg-red-500 text-white shadow-lg cursor-pointer' : 'bg-slate-200 text-slate-500 cursor-not-allowed'}`}>
            <span>Siguiente: Requisitos, Etapas y Filtros (0-5)</span><Sliders className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
