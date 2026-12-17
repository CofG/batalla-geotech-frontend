import React, { useState, useEffect } from 'react';
import { Vacancy, VacancyTemplate } from '@/types/recruitment';
import {
  DEFAULT_ABOUT_COMPANY,
  DEFAULT_ABOUT_COMPANY_IMAGE,
  BRAND_ASSETS,
  COMPANY_NAME_ENV,
} from '@/features/recruitment/data/initialData';
import { TemplateBar } from '@/features/recruitment/components/admin/vacancy-creator/TemplateBar';
import { VacancyStepOne } from '@/features/recruitment/components/admin/vacancy-creator/VacancyStepOne';
import { VacancyStepTwo } from '@/features/recruitment/components/admin/vacancy-creator/VacancyStepTwo';
import {
  StepOneState,
  StepTwoState,
  cloneDefaultDocuments,
  getSelectionStages,
  createInitialStep1,
  createInitialStep2,
  buildTemplatePayload,
  buildVacancyPayload,
} from '@/features/recruitment/components/admin/vacancy-creator/vacancyFormUtils';
import { Layers, Sliders, Lock, CheckCircle2, AlertCircle, X } from 'lucide-react';

interface AdminVacancyCreatorProps {
  mode: 'create' | 'edit';
  initialVacancy?: Vacancy | null;
  existingVacancies?: Vacancy[];
  templates: VacancyTemplate[];
  onPublishVacancy: (vacancy: Vacancy) => void;
  onSaveTemplate: (template: VacancyTemplate) => void;
  onUpdateTemplate?: (template: VacancyTemplate) => void;
  onDeleteTemplate?: (templateId: string) => void;
  onCancel?: () => void;
}

export const AdminVacancyCreator: React.FC<AdminVacancyCreatorProps> = ({
  mode,
  initialVacancy,
  existingVacancies = [],
  templates,
  onPublishVacancy,
  onSaveTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
  onCancel,
}) => {
  const [activeStep, setActiveStep] = useState<1 | 2>(1);
  const [showErrors, setShowErrors] = useState(false);
  const [formNotice, setFormNotice] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [pendingDuplicateVacancy, setPendingDuplicateVacancy] = useState<Vacancy | null>(null);
  const [step1, setStep1] = useState<StepOneState>(() => createInitialStep1(mode, initialVacancy));
  const [step2, setStep2] = useState<StepTwoState>(() => createInitialStep2(mode, initialVacancy));
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [templateNameInput, setTemplateNameInput] = useState('');

  useEffect(() => {
    setActiveStep(1);
    setShowErrors(false);
    setFormNotice(null);
    setSelectedTemplateId('');
    setIsSavingTemplate(false);
    setPendingDuplicateVacancy(null);
    setStep1(createInitialStep1(mode, initialVacancy));
    setStep2(createInitialStep2(mode, initialVacancy));
  }, [mode, initialVacancy]);

  const patchStep1 = (patch: Partial<StepOneState>) => setStep1((prev) => ({ ...prev, ...patch }));
  const patchStep2 = (patch: Partial<StepTwoState>) => setStep2((prev) => ({ ...prev, ...patch }));

  const hasInvalidDocumentName = step1.requiredDocuments.some((d) => !d.name.trim());
  const hasValidSelectionStage = step2.selectionStages.some((stage) => stage.trim());
  const isStep1Valid = Boolean(
    step1.title.trim() && step1.companyName.trim() && step1.area.trim() && step1.location.trim() && step1.description.trim() && !hasInvalidDocumentName
  );

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;
    const selectionStages = getSelectionStages(tpl.selectionProcess);
    patchStep1({
      title: tpl.title ?? '',
      ...(tpl.companyName !== undefined ? { companyName: tpl.companyName } : {}),
      area: tpl.area ?? '',
      location: tpl.location ?? '',
      workType: tpl.workType || 'Híbrido',
      contractType: tpl.contractType || 'Tiempo Completo',
      description: tpl.description ?? '',
      aboutCompany: tpl.aboutCompany !== undefined ? tpl.aboutCompany : DEFAULT_ABOUT_COMPANY,
      aboutCompanyImage: tpl.aboutCompanyImage || DEFAULT_ABOUT_COMPANY_IMAGE,
      aboutImagePreviewError: false,
      benefitsText: (tpl.benefits || []).join('\n'),
      requiredDocuments: tpl.requiredDocuments?.length
        ? tpl.requiredDocuments.map((doc, idx) => ({ ...doc, id: `doc-${Date.now()}-${idx}` }))
        : cloneDefaultDocuments(),
    });
    patchStep2({
      requirementsText: (tpl.requirements || []).join('\n'),
      selectionStages,
      measurementRequirements: (tpl.measurementRequirements || []).map((req, idx) => ({
        ...req,
        id: `req-tpl-${Date.now()}-${idx}`,
        vacancyId: '',
      })),
    });
    setShowErrors(false);
    setFormNotice({
      type: 'success',
      text: `Plantilla "${tpl.name}" cargada. Todos los campos (título, descripción, sobre nosotros, requisitos, beneficios y etapas) son editables; al terminar puedes publicar o actualizar la plantilla.`,
    });
  };

  const handleUpdateExistingTemplate = () => {
    const existing = templates.find((t) => t.id === selectedTemplateId);
    if (!existing || !onUpdateTemplate) return;
    if (!hasValidSelectionStage) {
      setFormNotice({ type: 'error', text: 'Incluye al menos una etapa con nombre o descripción antes de guardar la plantilla.' });
      return;
    }
    const updatedTemplate = buildTemplatePayload(existing.name, step1, step2, existing);
    onUpdateTemplate(updatedTemplate);
    setFormNotice({
      type: 'success',
      text: `Plantilla "${existing.name}" actualizada con tus textos y criterios actuales.`,
    });
  };

  const handleConfirmSaveTemplate = () => {
    if (!hasValidSelectionStage) {
      setFormNotice({ type: 'error', text: 'Incluye al menos una etapa con nombre o descripción antes de guardar la plantilla.' });
      return;
    }
    const cleanName = templateNameInput.trim();
    if (!cleanName) {
      setFormNotice({ type: 'error', text: 'Ingresa un nombre para identificar la plantilla antes de guardarla.' });
      return;
    }
    const newTemplate = buildTemplatePayload(cleanName, step1, step2);
    onSaveTemplate(newTemplate);
    setSelectedTemplateId(newTemplate.id);
    setIsSavingTemplate(false);
    setTemplateNameInput('');
    setFormNotice({ type: 'success', text: `Nueva plantilla "${cleanName}" guardada para reutilizar en futuras convocatorias.` });
  };

  const handleGoToStep2 = () => {
    if (!isStep1Valid) {
      setShowErrors(true);
      setFormNotice({ type: 'error', text: 'Completa todos los campos obligatorios (*) del Paso 1 y verifica que ningún documento tenga nombre vacío.' });
      return;
    }
    setShowErrors(false);
    setFormNotice(null);
    setActiveStep(2);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStep1Valid) {
      setActiveStep(1);
      setShowErrors(true);
      setFormNotice({ type: 'error', text: 'Por favor completa todos los campos obligatorios del Paso 1.' });
      return;
    }
    if (!step2.requirementsText.trim() || !hasValidSelectionStage) {
      setShowErrors(true);
      setFormNotice({ type: 'error', text: 'Completa los requisitos del candidato y asegúrate de incluir al menos una etapa con nombre o descripción.' });
      return;
    }
    if (step2.measurementRequirements.length === 0) {
      setFormNotice({ type: 'error', text: 'Debes incluir al menos 1 criterio de evaluación técnica en el Paso 2.' });
      return;
    }
    const savedVacancy = buildVacancyPayload(mode, initialVacancy, step1, step2);
    if (
      mode === 'create' &&
      existingVacancies.some((v) => v.status === 'activa' && v.title.trim().toLowerCase() === savedVacancy.title.toLowerCase())
    ) {
      setPendingDuplicateVacancy(savedVacancy);
      return;
    }
    onPublishVacancy(savedVacancy);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 my-6 sm:my-8 min-w-0">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-5 sm:p-8 min-w-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-6 border-b border-slate-200 min-w-0">
        <div className="flex items-start gap-4 min-w-0">
          <img src={BRAND_ASSETS.isotipo} alt={COMPANY_NAME_ENV} className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-red-50 text-[#D60000] border border-red-200 text-xs font-bold uppercase tracking-wider">
                {mode === 'edit' ? 'Modo Edición • Empresa' : 'Nueva Convocatoria • Empresa'}
              </span>
              <span className="text-xs text-slate-500 font-medium">RR. HH. / Líder TI</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 break-words">
              {mode === 'edit' ? 'Editar Convocatoria & Filtros Técnicos' : 'Creador de Vacante & Filtros Técnicos'}
            </h1>
            <p className="text-xs text-slate-600 break-words">
              {mode === 'edit'
                ? 'Actualiza la información general, documentación requerida o criterios de evaluación de esta oferta.'
                : 'Completa el Paso 1 y Paso 2, o carga una plantilla guardada para publicar rápidamente.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-2 rounded-2xl border border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setActiveStep(1)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeStep === 1 ? 'bg-red-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Paso 1: Datos y Documentos</span>
          </button>
          <button
            type="button"
            onClick={handleGoToStep2}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeStep === 2
                ? 'bg-red-600 text-white shadow-md'
                : isStep1Valid
                ? 'text-slate-700 hover:bg-slate-200 cursor-pointer'
                : 'text-slate-400 bg-slate-200/50 cursor-not-allowed opacity-80'
            }`}
            title={isStep1Valid ? 'Ir al Paso 2' : 'Bloqueado: Completa todos los datos obligatorios del Paso 1'}
          >
            {isStep1Valid ? <Sliders className="w-4 h-4 text-emerald-600" /> : <Lock className="w-3.5 h-3.5 text-slate-400" />}
            <span>Paso 2: Etapas y Filtros</span>
          </button>
        </div>
      </div>

      <TemplateBar
        templates={templates}
        selectedTemplateId={selectedTemplateId}
        onSelectTemplate={handleSelectTemplate}
        onUpdateExistingTemplate={onUpdateTemplate ? handleUpdateExistingTemplate : undefined}
        onDeleteTemplate={
          onDeleteTemplate
            ? (id) => {
                onDeleteTemplate(id);
                setSelectedTemplateId('');
                setFormNotice({ type: 'success', text: 'Plantilla eliminada.' });
              }
            : undefined
        }
        title={step1.title}
        isSavingTemplate={isSavingTemplate}
        templateNameInput={templateNameInput}
        onStartSaveTemplate={() => {
          setTemplateNameInput(step1.title.trim() ? `Plantilla: ${step1.title.trim()}` : '');
          setIsSavingTemplate(true);
        }}
        onCancelSaveTemplate={() => setIsSavingTemplate(false)}
        onTemplateNameChange={setTemplateNameInput}
        onConfirmSaveTemplate={handleConfirmSaveTemplate}
      />

      {formNotice && (
        <div
          className={`mt-5 p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            formNotice.type === 'error' ? 'bg-red-50 border-red-200 text-red-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {formNotice.type === 'error' ? <AlertCircle className="w-4 h-4 text-red-600 shrink-0" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
            <span>{formNotice.text}</span>
          </div>
          <button type="button" onClick={() => setFormNotice(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
      )}

      <form onSubmit={handlePublish} className="mt-7">
        {activeStep === 1 ? (
          <VacancyStepOne
            state={step1}
            showErrors={showErrors}
            isStep1Valid={isStep1Valid}
            onPatch={patchStep1}
            onUploadAboutImage={(file) => {
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result === 'string') patchStep1({ aboutCompanyImage: reader.result, aboutImagePreviewError: false });
              };
              reader.readAsDataURL(file);
            }}
            onCancel={onCancel}
            onGoToStep2={handleGoToStep2}
          />
        ) : (
          <VacancyStepTwo
            mode={mode}
            vacancyId={mode === 'edit' && initialVacancy ? initialVacancy.id : ''}
            state={step2}
            showErrors={showErrors}
            pendingDuplicateVacancy={pendingDuplicateVacancy}
            onPatch={patchStep2}
            onBackToStep1={() => setActiveStep(1)}
            onCancelDuplicate={() => {
              setPendingDuplicateVacancy(null);
              setActiveStep(1);
            }}
            onConfirmDuplicate={(vac) => {
              setPendingDuplicateVacancy(null);
              onPublishVacancy(vac);
            }}
          />
        )}
      </form>
      </div>
    </div>
  );
};
