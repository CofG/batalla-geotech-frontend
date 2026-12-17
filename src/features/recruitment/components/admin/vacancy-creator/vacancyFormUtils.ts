import {
  Vacancy,
  MeasurementRequirement,
  RequiredDocument,
  VacancyTemplate,
} from '@/types/recruitment';
import {
  DEFAULT_REQUIRED_DOCUMENTS,
  DEFAULT_ABOUT_COMPANY,
  DEFAULT_ABOUT_COMPANY_IMAGE,
  DEFAULT_BASE_SELECTION_STAGES,
  BRAND_ASSETS,
  COMPANY_NAME_ENV,
} from '@/features/recruitment/data/initialData';

export interface StepOneState {
  title: string;
  companyName: string;
  area: string;
  location: string;
  workType: 'Presencial' | 'Híbrido' | 'Remoto';
  contractType: 'Tiempo Completo' | 'Medio Tiempo' | 'Proyecto';
  description: string;
  requiredDocuments: RequiredDocument[];
  newDocName: string;
  newDocMandatory: boolean;
  aboutCompany: string;
  aboutCompanyImage: string;
  aboutImagePreviewError: boolean;
  benefitsText: string;
}

export interface StepTwoState {
  requirementsText: string;
  baseStages: [string, string];
  extraStages: string[];
  newStageText: string;
  measurementRequirements: MeasurementRequirement[];
  newSkillName: string;
  newSkillCategory: 'tecnica' | 'herramienta' | 'idioma' | 'blanda';
  newSkillDesc: string;
  newSkillExpected: number;
  newSkillMandatory: boolean;
}

export const cloneDefaultDocuments = (): RequiredDocument[] =>
  DEFAULT_REQUIRED_DOCUMENTS.map((doc, idx) => ({ ...doc, id: `doc-${Date.now()}-${idx}` }));

export const splitSelectionStages = (stages?: string[]): { base: [string, string]; extra: string[] } => {
  const clean = (stages || []).map((s) => s.trim()).filter(Boolean);
  if (clean.length === 0) return { base: [...DEFAULT_BASE_SELECTION_STAGES], extra: [] };
  return {
    base: [clean[0] || DEFAULT_BASE_SELECTION_STAGES[0], clean[1] || DEFAULT_BASE_SELECTION_STAGES[1]],
    extra: clean.slice(2),
  };
};

export const createInitialStep1 = (mode: 'create' | 'edit', vac?: Vacancy | null): StepOneState =>
  mode === 'edit' && vac
    ? {
        title: vac.title || '',
        companyName: vac.companyName || '',
        area: vac.area || '',
        location: vac.location || '',
        workType: vac.workType || 'Híbrido',
        contractType: vac.contractType || 'Tiempo Completo',
        description: vac.description || '',
        requiredDocuments: vac.requiredDocuments?.length
          ? vac.requiredDocuments.map((d) => ({ ...d }))
          : cloneDefaultDocuments(),
        newDocName: '',
        newDocMandatory: true,
        aboutCompany: vac.aboutCompany || DEFAULT_ABOUT_COMPANY,
        aboutCompanyImage: vac.aboutCompanyImage || DEFAULT_ABOUT_COMPANY_IMAGE,
        aboutImagePreviewError: false,
        benefitsText: (vac.benefits || []).join('\n'),
      }
    : {
        title: '',
        companyName: COMPANY_NAME_ENV,
        area: '',
        location: '',
        workType: 'Híbrido',
        contractType: 'Tiempo Completo',
        description: '',
        requiredDocuments: cloneDefaultDocuments(),
        newDocName: '',
        newDocMandatory: true,
        aboutCompany: DEFAULT_ABOUT_COMPANY,
        aboutCompanyImage: DEFAULT_ABOUT_COMPANY_IMAGE,
        aboutImagePreviewError: false,
        benefitsText: '',
      };

export const createInitialStep2 = (mode: 'create' | 'edit', vac?: Vacancy | null): StepTwoState => {
  const split =
    mode === 'edit' && vac
      ? splitSelectionStages(vac.selectionProcess)
      : { base: [...DEFAULT_BASE_SELECTION_STAGES] as [string, string], extra: [] };
  return {
    requirementsText: mode === 'edit' && vac ? (vac.requirements || []).join('\n') : '',
    baseStages: split.base,
    extraStages: split.extra,
    newStageText: '',
    measurementRequirements: mode === 'edit' && vac ? (vac.measurementRequirements || []).map((r) => ({ ...r })) : [],
    newSkillName: '',
    newSkillCategory: 'tecnica',
    newSkillDesc: '',
    newSkillExpected: 3,
    newSkillMandatory: true,
  };
};

export const buildTemplatePayload = (
  cleanName: string,
  step1: StepOneState,
  step2: StepTwoState,
  existingTemplate?: VacancyTemplate
): VacancyTemplate => ({
  id: existingTemplate ? existingTemplate.id : 'tpl-' + Date.now(),
  name: cleanName,
  title: step1.title.trim() || cleanName,
  companyName: step1.companyName.trim(),
  area: step1.area.trim(),
  location: step1.location.trim(),
  workType: step1.workType,
  contractType: step1.contractType,
  description: step1.description.trim(),
  requirements: step2.requirementsText.split('\n').map((l) => l.trim()).filter(Boolean),
  selectionProcess: [
    step2.baseStages[0].trim(),
    step2.baseStages[1].trim(),
    ...step2.extraStages.map((s) => s.trim()).filter(Boolean),
  ],
  aboutCompany: step1.aboutCompany.trim(),
  aboutCompanyImage: step1.aboutCompanyImage.trim() || DEFAULT_ABOUT_COMPANY_IMAGE,
  benefits: step1.benefitsText.split('\n').map((l) => l.trim()).filter(Boolean),
  requiredDocuments: step1.requiredDocuments
    .filter((d) => d.name.trim())
    .map((d, idx) => ({ ...d, id: `tpl-doc-${Date.now()}-${idx}`, name: d.name.trim() })),
  measurementRequirements: step2.measurementRequirements.map((r, idx) => ({
    ...r,
    id: `tpl-req-${Date.now()}-${idx}`,
    vacancyId: '',
  })),
  createdAt: existingTemplate ? existingTemplate.createdAt : new Date().toISOString(),
});

export const buildVacancyPayload = (
  mode: 'create' | 'edit',
  initialVacancy: Vacancy | null | undefined,
  step1: StepOneState,
  step2: StepTwoState
): Vacancy => {
  const vacancyId = mode === 'edit' && initialVacancy ? initialVacancy.id : 'vac-' + Date.now();
  const nowIso = new Date().toISOString();
  return {
    id: vacancyId,
    title: step1.title.trim(),
    companyName: step1.companyName.trim(),
    companyLogo: BRAND_ASSETS.isotipo,
    area: step1.area.trim(),
    location: step1.location.trim(),
    workType: step1.workType,
    contractType: step1.contractType,
    aboutCompany: step1.aboutCompany.trim(),
    aboutCompanyImage: step1.aboutCompanyImage.trim() || DEFAULT_ABOUT_COMPANY_IMAGE,
    description: step1.description.trim(),
    requirements: step2.requirementsText.split('\n').map((l) => l.trim()).filter(Boolean),
    selectionProcess: [
      step2.baseStages[0].trim(),
      step2.baseStages[1].trim(),
      ...step2.extraStages.map((s) => s.trim()).filter(Boolean),
    ],
    benefits: step1.benefitsText.split('\n').map((l) => l.trim()).filter(Boolean),
    requiredDocuments: step1.requiredDocuments.filter((d) => d.name.trim()).map((d) => ({ ...d, name: d.name.trim() })),
    exams: mode === 'edit' && initialVacancy && Array.isArray(initialVacancy.exams) ? initialVacancy.exams : [],
    examAccessMode: mode === 'edit' && initialVacancy?.examAccessMode ? initialVacancy.examAccessMode : 'all_first_stage',
    status: mode === 'edit' && initialVacancy ? initialVacancy.status : 'activa',
    createdAt: mode === 'edit' && initialVacancy ? initialVacancy.createdAt : nowIso,
    updatedAt: nowIso,
    measurementRequirements: step2.measurementRequirements.map((r) => ({ ...r, vacancyId })),
  };
};
