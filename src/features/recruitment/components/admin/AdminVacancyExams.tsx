import React, { useState, useEffect } from 'react';
import { Vacancy, VacancyExam, ExamQuestion, QuestionType, ExamApplicationMode } from '@/types/recruitment';
import { BRAND_ASSETS, COMPANY_NAME_ENV } from '@/features/recruitment/data/initialData';
import {
  LIKERT_OPTIONS,
  MINI_IPIP_SCORE_BANDS,
  MINI_IPIP_EXAM,
  MINI_IPIP_TRAIT_GROUPS,
  SITUATIONAL_SCORE_BANDS,
  SITUATIONAL_JUDGMENT_EXAM,
  SJT_OPTION_LABEL,
  detectPsychometricExamCategory,
  getMiniIpipTraitForQuestion,
  getSituationalScoringReference,
  normalizeSituationalOption,
  TraitKey,
} from '@/features/recruitment/data/psychometricEvaluations';
import {
  ClipboardList,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Save,
  X,
  CheckSquare,
  CircleDot,
  AlignLeft,
  Eye,
  EyeOff,
  Sliders,
  Clock,
} from 'lucide-react';

interface AdminVacancyExamsProps {
  vacancies: Vacancy[];
  selectedVacancyId: string;
  onSelectVacancy: (id: string) => void;
  onSaveVacancyExams: (vacancyId: string, exams: VacancyExam[], examAccessMode?: ExamApplicationMode) => void;
  onBackToApps: () => void;
}

const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  single_choice: 'Selección Única (Autocalificable)',
  multiple_choice: 'Selección Múltiple (Autocalificable)',
  open_text: 'Respuesta Abierta (Revisión Manual)',
};

export const AdminVacancyExams: React.FC<AdminVacancyExamsProps> = ({
  vacancies,
  selectedVacancyId,
  onSelectVacancy,
  onSaveVacancyExams,
  onBackToApps,
}) => {
  const activeVacancy = vacancies.find((v) => v.id === selectedVacancyId) || vacancies[0];
  const exams = activeVacancy?.exams || [];
  const examAccessMode: ExamApplicationMode = activeVacancy?.examAccessMode || 'all_first_stage';

  // Editor mode: null (list view), 'new' (creating exam), or exam.id (editing existing exam)
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [confirmDeleteExamId, setConfirmDeleteExamId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Exam form state
  const [examTitle, setExamTitle] = useState('');
  const [examDescription, setExamDescription] = useState('');
  const [examDurationMinutes, setExamDurationMinutes] = useState<number>(30);
  const [examIsEnabled, setExamIsEnabled] = useState<boolean>(true);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);

  // Question builder state
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qText, setQText] = useState('');
  const [qType, setQType] = useState<QuestionType>('single_choice');
  const [qPoints, setQPoints] = useState<number>(5);
  const [qOptions, setQOptions] = useState<string[]>(['', '']);
  const [qCorrectIndexes, setQCorrectIndexes] = useState<number[]>([]);
  const validCorrectOptionCount = qCorrectIndexes.filter(
    (idx) => Number.isInteger(idx) && idx >= 0 && idx < qOptions.length
  ).length;
  const editingExam = exams.find((exam) => exam.id === editingExamId);
  const editingExamCategory = editingExam
    ? detectPsychometricExamCategory(editingExam)
    : undefined;
  const usesMiniIpip = editingExamCategory === 'mini_ipip';
  const usesSituationalJudgment = editingExamCategory === 'situational_judgment';
  const usesSpecialScoring = usesMiniIpip || usesSituationalJudgment;
  const questionsMissingAnswerKey = questions.filter((question) => {
    if (question.type === 'open_text') return false;
    if (usesSpecialScoring) return false;
    return !(question.correctOptionIndexes || []).some(
      (idx) => Number.isInteger(idx) && idx >= 0 && idx < (question.options?.length || 0)
    );
  }).length;

  useEffect(() => {
    setEditingExamId(null);
    setConfirmDeleteExamId(null);
    setNotice(null);
  }, [selectedVacancyId]);

  const resetQuestionBuilder = () => {
    setEditingQuestionId(null);
    setQText('');
    setQType('single_choice');
    setQPoints(5);
    setQOptions(['', '']);
    setQCorrectIndexes([]);
  };

  const handleStartNewExam = () => {
    setEditingExamId('new');
    setExamTitle('');
    setExamDescription('');
    setExamDurationMinutes(30);
    setExamIsEnabled(true);
    setQuestions([]);
    resetQuestionBuilder();
    setNotice(null);
  };

  const handleStartEditExam = (exam: VacancyExam) => {
    const examCategory = detectPsychometricExamCategory(exam);
    setEditingExamId(exam.id);
    setExamTitle(exam.title);
    setExamDescription(exam.description || '');
    setExamDurationMinutes(
      exam.durationMinutes && exam.durationMinutes >= 1 ? Math.floor(exam.durationMinutes) : 30
    );
    setExamIsEnabled(exam.isEnabled !== false);
    setQuestions(
      exam.questions.map((question) => {
        const scoringReference =
          examCategory === 'situational_judgment'
            ? getSituationalScoringReference(question)
            : undefined;
        const bestPoints = scoringReference?.bestPoints ?? question.bestPoints;
        const worstPoints = scoringReference?.worstPoints ?? question.worstPoints;
        return {
          ...question,
          options: question.options
            ? [...question.options]
            : examCategory === 'mini_ipip'
              ? [...LIKERT_OPTIONS]
              : undefined,
          correctOptionIndexes: question.correctOptionIndexes
            ? [...question.correctOptionIndexes]
            : undefined,
          bestPoints: bestPoints ? { ...bestPoints } : undefined,
          worstPoints: worstPoints ? { ...worstPoints } : undefined,
          trait:
            examCategory === 'mini_ipip'
              ? getMiniIpipTraitForQuestion(question)
              : question.trait,
        };
      })
    );
    resetQuestionBuilder();
    setNotice(null);
  };

  const handleChangeAccessMode = (nextMode: ExamApplicationMode) => {
    if (!activeVacancy) return;
    onSaveVacancyExams(activeVacancy.id, exams, nextMode);
    setNotice({
      type: 'success',
      text:
        nextMode === 'all_first_stage'
          ? 'Modo A activado: el postulante debe completar todas las evaluaciones activas desde su postulación (Etapa 1).'
          : 'Modo B activado: el postulante solo visualizará y rendirá las pruebas que marques como Habilitada.',
    });
  };

  const handleToggleExamEnabled = (examId: string) => {
    if (!activeVacancy) return;
    let nextStatus = true;
    const updated = exams.map((ex) => {
      if (ex.id !== examId) return ex;
      nextStatus = ex.isEnabled === false;
      return { ...ex, isEnabled: nextStatus };
    });
    onSaveVacancyExams(activeVacancy.id, updated, examAccessMode);
    setNotice({
      type: 'success',
      text: nextStatus
        ? 'Prueba habilitada. Ahora es visible y rendible para los postulantes.'
        : 'Prueba ocultada / pendiente. Los postulantes no podrán verla hasta que la habilites.',
    });
  };

  const handleDeleteExam = (examId: string) => {
    if (!activeVacancy) return;
    const updated = exams.filter((e) => e.id !== examId);
    onSaveVacancyExams(activeVacancy.id, updated, examAccessMode);
    setConfirmDeleteExamId(null);
    if (editingExamId === examId) {
      setEditingExamId(null);
    }
    setNotice({ type: 'success', text: 'Prueba eliminada de la convocatoria.' });
  };

  const handleAddPsychometricTemplate = (
    template: VacancyExam,
    categoryLabel: string
  ) => {
    if (!activeVacancy) return;
    if (
      exams.some(
        (exam) =>
          detectPsychometricExamCategory(exam) === template.examCategory
      )
    ) {
      setNotice({
        type: 'error',
        text: `${categoryLabel} ya está agregada a esta convocatoria.`,
      });
      return;
    }
    const examCopy: VacancyExam = {
      ...template,
      id: `${template.id}-${activeVacancy.id}`,
      isEnabled: true,
      questions: template.questions.map((question) => ({
        ...question,
        options: question.options ? [...question.options] : undefined,
        bestPoints: question.bestPoints ? { ...question.bestPoints } : undefined,
        worstPoints: question.worstPoints ? { ...question.worstPoints } : undefined,
      })),
    };
    onSaveVacancyExams(
      activeVacancy.id,
      [...exams, examCopy],
      examAccessMode
    );
    setNotice({
      type: 'success',
      text: `${categoryLabel} agregada correctamente.`,
    });
  };

  const handleQuestionTypeChange = (nextType: QuestionType) => {
    setQType(nextType);
    if (nextType === 'open_text') {
      setQCorrectIndexes([]);
    } else {
      if (qOptions.length < 2) {
        setQOptions(['', '']);
      }
      if (nextType === 'single_choice') {
        setQCorrectIndexes((prev) => (prev.length > 0 ? [prev[0]] : []));
      }
    }
  };

  const handleToggleCorrectOption = (idx: number) => {
    if (qType === 'single_choice') {
      setQCorrectIndexes((prev) => (prev.includes(idx) ? [] : [idx]));
    } else {
      setQCorrectIndexes((prev) =>
        prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx].sort((a, b) => a - b)
      );
    }
  };

  const handleAddOption = () => {
    setQOptions((prev) => [...prev, '']);
  };

  const handleRemoveOption = (idx: number) => {
    if (qOptions.length <= 2) return;
    setQOptions((prev) => prev.filter((_, i) => i !== idx));
    setQCorrectIndexes((prev) =>
      prev
        .filter((i) => i !== idx)
        .map((i) => (i > idx ? i - 1 : i))
    );
  };

  const handleSaveQuestion = () => {
    if (!qText.trim()) {
      setNotice({ type: 'error', text: 'Ingresa el enunciado de la pregunta.' });
      return;
    }
    if (!qPoints || qPoints < 1) {
      setNotice({ type: 'error', text: 'El puntaje de la pregunta debe ser mayor o igual a 1.' });
      return;
    }

    let cleanedOptions: string[] | undefined;
    let cleanedCorrect: number[] | undefined;

    if (qType === 'single_choice' || qType === 'multiple_choice') {
      cleanedOptions = qOptions.map((o) => o.trim());
      if (cleanedOptions.some((o) => !o)) {
        setNotice({ type: 'error', text: 'Completa el texto de todas las opciones de respuesta.' });
        return;
      }
      cleanedCorrect = qCorrectIndexes.filter((idx) => idx >= 0 && idx < cleanedOptions.length);
      if (cleanedCorrect.length === 0) {
        setNotice({
          type: 'error',
          text: 'Marca al menos una respuesta correcta para la autocalificación.',
        });
        return;
      }
    }

    const questionObj: ExamQuestion = {
      id: editingQuestionId || 'q-' + Date.now(),
      text: qText.trim(),
      type: qType,
      points: Number(qPoints),
      ...(cleanedOptions ? { options: cleanedOptions, correctOptionIndexes: cleanedCorrect } : {}),
    };

    if (editingQuestionId) {
      setQuestions((prev) => prev.map((q) => (q.id === editingQuestionId ? questionObj : q)));
    } else {
      setQuestions((prev) => [...prev, questionObj]);
    }

    setNotice(null);
    resetQuestionBuilder();
  };

  const handleEditQuestion = (q: ExamQuestion) => {
    setEditingQuestionId(q.id);
    setQText(q.text);
    setQType(q.type);
    setQPoints(q.points);
    setQOptions(q.options && q.options.length >= 2 ? [...q.options] : ['', '']);
    setQCorrectIndexes(q.correctOptionIndexes ? [...q.correctOptionIndexes] : []);
  };

  const handleRemoveQuestion = (qId: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== qId));
    if (editingQuestionId === qId) {
      resetQuestionBuilder();
    }
  };

  const updateSpecialQuestion = (
    questionId: string,
    update: (question: ExamQuestion) => ExamQuestion
  ) => {
    setQuestions((prev) =>
      prev.map((question) =>
        question.id === questionId ? update(question) : question
      )
    );
    setNotice(null);
  };

  const updateSpecialQuestionText = (questionId: string, text: string) => {
    updateSpecialQuestion(questionId, (question) => ({ ...question, text }));
  };

  const updateSpecialOption = (
    questionId: string,
    optionIndex: number,
    optionText: string
  ) => {
    updateSpecialQuestion(questionId, (question) => ({
      ...question,
      options: question.options?.map((option, index) =>
        index === optionIndex ? optionText : option
      ),
    }));
  };

  const updateMiniIpipTrait = (questionId: string, trait: TraitKey) => {
    updateSpecialQuestion(questionId, (question) => ({ ...question, trait }));
  };

  const updateSituationalPoints = (
    questionId: string,
    role: 'best' | 'worst',
    optionIndex: number,
    points: number
  ) => {
    if (!Number.isInteger(points) || points < 0 || points > 2) return;
    updateSpecialQuestion(questionId, (question) =>
      role === 'best'
        ? {
            ...question,
            bestPoints: { ...question.bestPoints, [optionIndex]: points },
          }
        : {
            ...question,
            worstPoints: { ...question.worstPoints, [optionIndex]: points },
          }
    );
  };

  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVacancy) return;

    if (!examTitle.trim()) {
      setNotice({ type: 'error', text: 'Ingresa un título para la prueba.' });
      return;
    }
    if (questions.length === 0) {
      setNotice({ type: 'error', text: 'Agrega al menos 1 pregunta antes de guardar la prueba.' });
      return;
    }

    if (
      usesMiniIpip &&
      questions.some(
        (question) =>
          !question.text.trim() ||
          question.options?.length !== LIKERT_OPTIONS.length ||
          question.options.some((option) => !option.trim()) ||
          !MINI_IPIP_TRAIT_GROUPS.some((group) => group.trait === question.trait)
      )
    ) {
      setNotice({
        type: 'error',
        text: 'Completa los 20 ítems, sus cinco opciones Likert y el rasgo asignado a cada uno.',
      });
      return;
    }

    if (
      usesSituationalJudgment &&
      questions.some((question) => {
        const configuredBestPoints = question.bestPoints || {};
        const configuredWorstPoints = question.worstPoints || {};
        const bestPoints = Object.keys(configuredBestPoints).map(
          (index) => configuredBestPoints[Number(index)]
        );
        const worstPoints = Object.keys(configuredWorstPoints).map(
          (index) => configuredWorstPoints[Number(index)]
        );
        return (
          !question.text.trim() ||
          question.options?.length !== 4 ||
          question.options.some((option) => !normalizeSituationalOption(option).trim()) ||
          !bestPoints.every((points) => Number.isInteger(points) && points >= 0 && points <= 2) ||
          !worstPoints.every((points) => Number.isInteger(points) && points >= 0 && points <= 2) ||
          !bestPoints.some((points) => points > 0) ||
          !worstPoints.some((points) => points > 0)
        );
      })
    ) {
      setNotice({
        type: 'error',
        text: 'Cada escenario requiere cuatro opciones y al menos una puntuación MEJOR y PEOR válida entre 0 y 2.',
      });
      return;
    }

    const parsedDuration = Number(examDurationMinutes);
    if (!Number.isInteger(parsedDuration) || parsedDuration < 1) {
      setNotice({
        type: 'error',
        text: 'El tiempo límite debe ser un número entero mayor o igual a 1 minuto.',
      });
      return;
    }

    const examToSave: VacancyExam = {
      id: editingExamId && editingExamId !== 'new' ? editingExamId : 'exam-' + Date.now(),
      title: examTitle.trim(),
      description: examDescription.trim() || undefined,
      durationMinutes: parsedDuration,
      questions,
      isEnabled: examIsEnabled,
      ...(editingExamCategory ? { examCategory: editingExamCategory } : {}),
    };

    const updatedExams =
      editingExamId && editingExamId !== 'new'
        ? exams.map((ex) => (ex.id === editingExamId ? examToSave : ex))
        : [...exams, examToSave];

    onSaveVacancyExams(activeVacancy.id, updatedExams, examAccessMode);
    setEditingExamId(null);
    setNotice({
      type: 'success',
      text: `Prueba "${examToSave.title}" guardada correctamente en la convocatoria.`,
    });
  };

  if (!activeVacancy) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 my-8 text-center">
        <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-3">
          <h2 className="text-base font-extrabold text-slate-900">No hay convocatorias activas</h2>
          <p className="text-xs text-slate-500">Crea una convocatoria primero para asignarle pruebas.</p>
          <button
            type="button"
            onClick={onBackToApps}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#D60000] text-white cursor-pointer"
          >
            Volver
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-6 sm:my-8 space-y-6 sm:space-y-7 min-w-0">
      {/* Top Banner */}
      <div className="bg-white text-slate-900 p-5 sm:p-7 rounded-2xl shadow-sm border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-5 min-w-0">
        <div className="flex items-start gap-3.5 min-w-0">
          <img
            src={BRAND_ASSETS.isotipo}
            alt={COMPANY_NAME_ENV}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1 shrink-0 mt-0.5"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2.5 mb-1">
              <span className="px-2 py-0.5 rounded bg-red-50 text-[#D60000] border border-red-200 text-[10px] font-bold uppercase tracking-wider">
                Pruebas Dinámicas
              </span>
              <span className="text-xs text-slate-500 font-medium">RR. HH. / Líder TI</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-bold flex items-center gap-2.5 text-slate-900 break-words">
              <ClipboardList className="w-5 h-5 sm:w-6 sm:h-6 text-[#D60000] shrink-0" />
              <span className="min-w-0">Gestión de Pruebas por Convocatoria</span>
            </h1>
            <p className="text-xs text-slate-600 pt-0.5 break-words">
              Convocatoria activa: <strong className="text-[#D60000]">{activeVacancy.title}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3 w-full lg:w-auto min-w-0">
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 w-full sm:w-auto sm:min-w-[220px] sm:max-w-xs min-w-0">
            <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-1">
              Seleccionar Convocatoria
            </label>
            <select
              value={selectedVacancyId}
              onChange={(e) => onSelectVacancy(e.target.value)}
              className="w-full min-w-0 truncate bg-white text-slate-900 font-semibold text-xs px-3 py-1.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              {vacancies.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onBackToApps}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Volver a Postulaciones</span>
          </button>

          {editingExamId === null && (
            <button
              type="button"
              onClick={handleStartNewExam}
              className="px-4 py-2.5 rounded-xl bg-[#D60000] hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Nueva Prueba</span>
            </button>
          )}
          {editingExamId === null && (
            <>
              <button
                type="button"
                onClick={() =>
                  handleAddPsychometricTemplate(MINI_IPIP_EXAM, 'Mini-IPIP')
                }
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-red-50 text-[#D60000] border border-red-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Agregar Mini-IPIP</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleAddPsychometricTemplate(
                    SITUATIONAL_JUDGMENT_EXAM,
                    'Juicio Situacional'
                  )
                }
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-red-50 text-[#D60000] border border-red-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Agregar Juicio Situacional</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {notice && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            notice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
            <X className="w-4 h-4 text-slate-400 hover:text-slate-700" />
          </button>
        </div>
      )}

      {/* Exam List View */}
      {editingExamId === null && (
        <div className="space-y-6">
          {/* Exam Application Mode Selector */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4 h-4 text-[#D60000] shrink-0" />
                <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-900">
                  Modo de Aplicación de Evaluaciones
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                Configura cuándo visualizan y rinden estas pruebas los postulantes
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleChangeAccessMode('all_first_stage')}
                className={`text-left p-4 rounded-xl border-2 transition-all cursor-pointer space-y-2 ${
                  examAccessMode === 'all_first_stage'
                    ? 'border-[#D60000] bg-red-50/60 shadow-xs'
                    : 'border-slate-200 bg-slate-50 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-900">
                    Modo A: Todas en primera etapa
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      examAccessMode === 'all_first_stage'
                        ? 'bg-[#D60000] text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {examAccessMode === 'all_first_stage' ? 'Activo' : 'Seleccionar'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  El postulante debe completar todas las evaluaciones activas desde su postulación (Etapa 1).
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleChangeAccessMode('admin_enabled_only')}
                className={`text-left p-4 rounded-xl border-2 transition-all cursor-pointer space-y-2 ${
                  examAccessMode === 'admin_enabled_only'
                    ? 'border-[#D60000] bg-red-50/60 shadow-xs'
                    : 'border-slate-200 bg-slate-50 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-900">
                    Modo B: Solo las habilitadas por el administrador
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      examAccessMode === 'admin_enabled_only'
                        ? 'bg-[#D60000] text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {examAccessMode === 'admin_enabled_only' ? 'Activo' : 'Seleccionar'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Activa o desactiva individualmente cada prueba (Habilitada / Oculta o pendiente). El postulante únicamente visualiza las habilitadas.
                </p>
              </button>
            </div>
          </div>

          {exams.length === 0 ? (
            <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center space-y-3">
              <ClipboardList className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">
                Esta convocatoria aún no tiene pruebas configuradas
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Crea pruebas de conocimientos (Word, Excel, programación, casos prácticos) con preguntas de selección única, múltiple o respuesta abierta.
              </p>
              <button
                type="button"
                onClick={handleStartNewExam}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer shadow"
              >
                <Plus className="w-4 h-4" />
                <span>Crear Primera Prueba</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
              {exams.map((exam, idx) => {
                const examCategory = detectPsychometricExamCategory(exam);
                const totalPoints =
                  examCategory === 'mini_ipip'
                    ? 100
                    : examCategory === 'situational_judgment'
                      ? 20
                      : exam.questions.reduce((acc, q) => acc + q.points, 0);
                const questionCountLabel =
                  examCategory === 'mini_ipip'
                    ? 'afirmaciones'
                    : examCategory === 'situational_judgment'
                      ? 'escenarios'
                      : 'preguntas';
                const hasManual = exam.questions.some((q) => q.type === 'open_text');
                const isExamEnabled = exam.isEnabled !== false;

                return (
                  <div
                    key={exam.id}
                    className={`bg-white rounded-2xl border shadow-sm p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all ${
                      examAccessMode === 'admin_enabled_only' && !isExamEnabled
                        ? 'border-slate-200 opacity-85 bg-slate-50/70'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-600">
                              Prueba #{idx + 1}
                            </span>
                            {examCategory === 'mini_ipip' && (
                              <span className="rounded bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                                Mini-IPIP
                              </span>
                            )}
                            {examCategory === 'situational_judgment' && (
                              <span className="rounded bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-800">
                                Juicio situacional
                              </span>
                            )}
                            {examAccessMode === 'admin_enabled_only' ? (
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                                  isExamEnabled
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {isExamEnabled ? 'Habilitada' : 'Oculta o pendiente'}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-red-50 text-[#D60000] border border-red-200 text-[10px] font-bold">
                                Activa en 1.ª etapa
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-extrabold text-slate-900 break-words">{exam.title}</h3>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-extrabold shrink-0">
                          {totalPoints} pts
                        </span>
                      </div>

                      {exam.description && (
                        <p className="text-xs text-slate-600 break-words">{exam.description}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                          {exam.questions.length} {questionCountLabel}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-semibold">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{exam.durationMinutes && exam.durationMinutes >= 1 ? Math.floor(exam.durationMinutes) : 30} min</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            hasManual
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {hasManual ? 'Incluye revisión manual' : '100% Autocalificable'}
                        </span>
                      </div>
                    </div>

                    {confirmDeleteExamId === exam.id ? (
                      <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-red-900">¿Eliminar esta prueba?</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteExamId(null)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExam(exam.id)}
                            className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                        {examAccessMode === 'admin_enabled_only' ? (
                          <button
                            type="button"
                            onClick={() => handleToggleExamEnabled(exam.id)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                              isExamEnabled
                                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                                : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200'
                            }`}
                          >
                            {isExamEnabled ? (
                              <>
                                <Eye className="w-3.5 h-3.5 shrink-0" />
                                <span>Habilitada (Ocultar)</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5 shrink-0" />
                                <span>Oculta (Habilitar)</span>
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-500">
                            Obligatoria al postular
                          </span>
                        )}

                        <div className="flex items-center gap-2.5 ml-auto">
                          <button
                            type="button"
                            onClick={() => handleStartEditExam(exam)}
                            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>
                              {examCategory
                                ? 'Editar plantilla'
                                : 'Editar Preguntas'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteExamId(exam.id)}
                            className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 cursor-pointer"
                            title="Eliminar prueba"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Exam Create / Edit Form */}
      {editingExamId !== null && (
        <form
          onSubmit={handleSaveExam}
          className="bg-white rounded-3xl border border-slate-200 shadow-lg p-5 sm:p-8 space-y-6 sm:space-y-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingExamId === 'new' ? 'Crear Nueva Prueba' : 'Editar Prueba Existente'}
              </h2>
              <p className="text-xs text-slate-500">
                {usesSpecialScoring
                  ? 'Consulta la estructura y las reglas de puntuación de la plantilla; puedes modificar su título e instrucciones.'
                  : 'Define el título, agrega preguntas de selección o texto abierto y guarda la prueba.'}
              </p>
              {editingExamId !== 'new' && (
                <p role="status" className="pt-1 text-[11px] font-semibold text-amber-800">
                  Editando “{editingExam?.title || examTitle}”. Los cambios quedarán pendientes hasta guardar la prueba.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setEditingExamId(null)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          {usesMiniIpip && (
            <section
              aria-label="Referencia de calificación Mini-IPIP"
              className="space-y-4 rounded-2xl border border-sky-200 bg-sky-50 p-4 sm:p-5"
            >
              <div>
                <h3 className="text-sm font-extrabold text-sky-950">
                  Plantilla Mini-IPIP · 20 afirmaciones · escala 1–5
                </h3>
                <p className="mt-1 text-xs text-sky-900">
                  Cada rasgo suma cuatro ítems (rango 4–20); el total de la prueba es sobre 100.
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {MINI_IPIP_TRAIT_GROUPS.map((group) => (
                  <div
                    key={group.trait}
                    className="rounded-xl border border-sky-200 bg-white p-3 text-xs"
                  >
                    <p className="font-extrabold text-slate-900">{group.label}</p>
                    <p className="mt-1 text-slate-600">
                      Ítems: {group.itemNumbers.join(', ')}
                    </p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                {MINI_IPIP_SCORE_BANDS.map((band) => (
                  <span
                    key={band.band}
                    className="rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-sky-950"
                  >
                    {band.min}–{band.max}: {band.band}
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-sky-900">
                Interpretación orientativa; no sustituye una evaluación clínica.
              </p>
            </section>
          )}

          {usesSituationalJudgment && (
            <section
              aria-label="Referencia de calificación de juicio situacional"
              className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50 p-4 sm:p-5"
            >
              <div>
                <h3 className="text-sm font-extrabold text-violet-950">
                  Plantilla de Juicio Situacional · 5 escenarios · sobre 20 puntos
                </h3>
                <p className="mt-1 text-xs text-violet-900">
                  Cada escenario suma hasta 4 puntos: se califican por separado las selecciones MEJOR y PEOR.
                </p>
              </div>
              <div className="grid gap-2">
                {SITUATIONAL_SCORE_BANDS.map((band) => (
                  <div
                    key={band.min}
                    className="rounded-xl border border-violet-200 bg-white p-3 text-xs"
                  >
                    <p className="font-extrabold text-slate-900">
                      {band.min}–{band.max}: {band.label}
                    </p>
                    <p className="mt-1 text-slate-600">{band.description}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Exam Title, Description & Duration */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Título de la Prueba <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="Ej. Prueba 1: Conocimientos de Excel y Word"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Descripción / Instrucciones (Opcional)
              </label>
              <input
                type="text"
                value={examDescription}
                onChange={(e) => setExamDescription(e.target.value)}
                placeholder="Ej. Responde según tu experiencia práctica en herramientas ofimáticas"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-red-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tiempo límite (minutos) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                step={1}
                required
                value={examDurationMinutes}
                onChange={(e) => {
                  const val = e.target.value;
                  setExamDurationMinutes(val === '' ? 0 : Math.floor(Number(val)));
                }}
                placeholder="30"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
              />
            </div>

            {examAccessMode === 'admin_enabled_only' && (
              <div className="md:col-span-3">
                <label className="inline-flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={examIsEnabled}
                    onChange={(e) => setExamIsEnabled(e.target.checked)}
                    className="accent-[#D60000] w-4 h-4"
                  />
                  <span>
                    Habilitada para postulantes (si la desmarcas, quedará oculta o pendiente hasta que la actives)
                  </span>
                </label>
              </div>
            )}
          </div>

          <div
            className={`bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 ${
              usesSpecialScoring ? 'hidden' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Plus className="w-4 h-4 text-red-600" />
                <span>{editingQuestionId ? 'Editando Pregunta' : 'Agregar Nueva Pregunta'}</span>
              </h3>
              {editingQuestionId && (
                <button
                  type="button"
                  onClick={resetQuestionBuilder}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  Cancelar edición de pregunta
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1.5">
                  Tipo de Pregunta
                </label>
                <select
                  value={qType}
                  onChange={(e) => handleQuestionTypeChange(e.target.value as QuestionType)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
                >
                  <option value="single_choice">Selección Única (Autocalificable)</option>
                  <option value="multiple_choice">Selección Múltiple (Autocalificable)</option>
                  <option value="open_text">Respuesta Abierta de Texto (Revisión Manual RR. HH.)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1.5">
                  Puntaje Máximo
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={qPoints}
                  onChange={(e) => setQPoints(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-red-600"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleSaveQuestion}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingQuestionId ? 'Actualizar Pregunta' : 'Agregar Pregunta'}</span>
                </button>
              </div>

              <div className="md:col-span-4">
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1.5">
                  Enunciado de la Pregunta <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="Escribe aquí la pregunta que responderá el postulante..."
                  className="w-full p-3.5 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-red-500"
                />
              </div>
            </div>

            {/* Choice Options Builder */}
            {(qType === 'single_choice' || qType === 'multiple_choice') && (
              <div className="space-y-3 pt-3 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700">
                    Opciones de respuesta (marca la(s) correcta(s) para autocalificación):
                  </span>
                  <button
                    type="button"
                    onClick={handleAddOption}
                    className="text-xs font-bold text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar opción</span>
                  </button>
                </div>

                <div
                  role="status"
                  aria-live="polite"
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] font-semibold ${
                    validCorrectOptionCount > 0
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50 text-amber-900'
                  }`}
                >
                  {validCorrectOptionCount > 0 ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {validCorrectOptionCount > 0
                      ? `${validCorrectOptionCount} respuesta(s) marcada(s) como correcta(s).`
                      : 'Aún no hay una respuesta correcta marcada; selecciónala antes de agregar la pregunta.'}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {qOptions.map((opt, idx) => {
                    const isCorrect = qCorrectIndexes.includes(idx);
                    return (
                      <div key={idx} className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleToggleCorrectOption(idx)}
                          aria-pressed={isCorrect}
                          className={`px-2.5 sm:px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 ${
                            isCorrect
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : 'bg-white text-slate-500 border-slate-300 hover:bg-slate-100'
                          }`}
                          title="Marcar como respuesta correcta"
                        >
                          {qType === 'single_choice' ? (
                            <CircleDot className="w-3.5 h-3.5" />
                          ) : (
                            <CheckSquare className="w-3.5 h-3.5" />
                          )}
                          <span className="hidden sm:inline">{isCorrect ? 'Correcta' : 'Marcar'}</span>
                        </button>

                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQOptions((prev) => prev.map((o, i) => (i === idx ? val : o)));
                          }}
                          placeholder={`Opción ${idx + 1}`}
                          className="flex-1 min-w-0 px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                        />

                        {qOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveOption(idx)}
                            className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                            title="Quitar opción"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Open text hint */}
            {qType === 'open_text' && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 flex items-center gap-2.5">
                <AlignLeft className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Esta pregunta mostrará un cuadro de texto al postulante y quedará marcada para{' '}
                  <strong>revisión y calificación manual de RR. HH.</strong>
                </span>
              </div>
            )}
          </div>
          {usesSpecialScoring && (
            <div
              role="status"
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs font-semibold text-slate-700"
            >
              Edita los enunciados, opciones y configuraciones de calificación en cada ítem. Se conserva la cantidad y el orden para mantener la escala Mini-IPIP y los escenarios A–D.
            </div>
          )}

          {/* Questions List in Current Exam */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                Preguntas en esta Prueba ({questions.length})
              </h3>
              <span className="text-xs font-bold text-slate-600">
                Puntaje máximo:{' '}
                {usesMiniIpip
                  ? 100
                  : usesSituationalJudgment
                    ? 20
                    : questions.reduce((acc, q) => acc + q.points, 0)}{' '}
                pts
              </span>
            </div>
            {questionsMissingAnswerKey > 0 && (
              <div role="status" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] font-semibold text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  {questionsMissingAnswerKey} pregunta(s) autocalificable(s) no tiene(n) una respuesta correcta válida marcada.
                  Edítalas para evitar que queden sin clave de calificación.
                </span>
              </div>
            )}

            {questions.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-2xl text-xs text-slate-500">
                Aún no has agregado preguntas a esta prueba.
              </div>
            ) : (
              <div className="space-y-3.5">
                {questions.map((q, idx) => {
                  const markedCorrectCount = (q.correctOptionIndexes || []).filter(
                    (optionIndex) =>
                      Number.isInteger(optionIndex) &&
                      optionIndex >= 0 &&
                      optionIndex < (q.options?.length || 0)
                  ).length;
                  const traitGroup = MINI_IPIP_TRAIT_GROUPS.find(
                    (group) => group.trait === q.trait
                  );
                  return (
                  <div
                    key={q.id}
                    className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                            {usesMiniIpip
                              ? 'Escala Likert 1–5'
                              : usesSituationalJudgment
                                ? 'Juicio situacional · MEJOR / PEOR'
                                : QUESTION_TYPE_LABELS[q.type]}
                          </span>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-red-100 text-red-700">
                            {usesMiniIpip
                              ? 'Aporte al rasgo: 1–5'
                              : usesSituationalJudgment
                                ? 'Hasta 4 pts'
                                : `${q.points} pts`}
                          </span>
                          {q.type !== 'open_text' && (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                usesSpecialScoring
                                  ? 'bg-sky-100 text-sky-800'
                                  : markedCorrectCount > 0
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {usesSpecialScoring
                                ? 'Calificación especializada'
                                : markedCorrectCount > 0
                                ? `${markedCorrectCount} correcta(s) marcada(s)`
                                : 'Sin respuesta correcta marcada'}
                            </span>
                          )}
                        </div>
                        {usesSpecialScoring ? (
                          <label className="block w-full space-y-1">
                            <span className="text-[10px] font-bold uppercase text-slate-500">
                              {usesMiniIpip ? `Ítem ${idx + 1}` : `Escenario ES${idx + 1}`}
                            </span>
                            <textarea
                              rows={usesSituationalJudgment ? 5 : 2}
                              value={
                                usesSituationalJudgment
                                  ? q.text.split('\n\n')[0]
                                  : q.text
                              }
                              onChange={(event) =>
                                updateSpecialQuestionText(q.id, event.target.value)
                              }
                              aria-label={`Enunciado ${idx + 1}`}
                              className={`w-full resize-y rounded-lg border border-slate-300 bg-white p-2 text-sm font-semibold leading-relaxed text-slate-900 focus:ring-2 focus:ring-red-500 ${
                                usesSituationalJudgment ? 'min-h-32' : ''
                              }`}
                            />
                          </label>
                        ) : (
                          <p className="text-sm font-bold text-slate-900">
                            {idx + 1}. {q.text}
                          </p>
                        )}
                        {usesMiniIpip && (
                          <label className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-sky-800">
                            <span>Rasgo</span>
                            <select
                              value={q.trait || traitGroup?.trait || ''}
                              onChange={(event) =>
                                updateMiniIpipTrait(
                                  q.id,
                                  event.target.value as TraitKey
                                )
                              }
                              aria-label={`Rasgo del ítem ${idx + 1}`}
                              className="rounded-lg border border-sky-200 bg-white px-2 py-1 text-slate-800"
                            >
                              {MINI_IPIP_TRAIT_GROUPS.map((group) => (
                                <option key={group.trait} value={group.trait}>
                                  {group.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                      </div>

                      {!usesSpecialScoring && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditQuestion(q)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 cursor-pointer"
                            title="Editar pregunta"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveQuestion(q.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Eliminar pregunta"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {q.options && !usesSituationalJudgment && (
                      <div className={`grid gap-2.5 pt-2 ${usesMiniIpip ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
                        {q.options.map((opt, optIdx) => {
                          const isCorrect = q.correctOptionIndexes?.includes(optIdx);
                          return (
                            <div
                              key={optIdx}
                              className={`px-3 py-2 rounded-lg text-xs border flex items-center justify-between gap-2 ${
                                isCorrect
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                                  : 'bg-white border-slate-200 text-slate-600'
                              }`}
                            >
                              {usesMiniIpip ? (
                                <>
                                  <span className="shrink-0 font-extrabold text-sky-800">
                                    {optIdx + 1}
                                  </span>
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(event) =>
                                      updateSpecialOption(
                                        q.id,
                                        optIdx,
                                        event.target.value
                                      )
                                    }
                                    aria-label={`Opción ${optIdx + 1} del ítem ${idx + 1}`}
                                    className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800"
                                  />
                                </>
                              ) : (
                                <>
                                  <span>{opt}</span>
                                  {isCorrect && (
                                    <span className="text-[10px] font-extrabold text-emerald-700 shrink-0">
                                      ✓ Correcta
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {usesSituationalJudgment && q.options && (
                      <section
                        aria-label={`Clave de calificación del escenario ${idx + 1}`}
                        className="space-y-2 rounded-xl border border-violet-200 bg-violet-50 p-3"
                      >
                        <h4 className="text-[11px] font-extrabold uppercase tracking-wide text-violet-950">
                          Clave de referencia · hasta 4 pts
                        </h4>
                        <div className="grid gap-2">
                          {q.options.map((option, optionIndex) => (
                            <div
                              key={optionIndex}
                              className="space-y-2 rounded-lg border border-violet-100 bg-white px-2.5 py-2 text-[11px]"
                            >
                              <label className="flex items-start gap-2">
                                <strong className="shrink-0 pt-2 text-slate-700">
                                  {SJT_OPTION_LABEL(optionIndex)}.
                                </strong>
                                <textarea
                                  rows={4}
                                  value={normalizeSituationalOption(option)}
                                  onChange={(event) =>
                                    updateSpecialOption(
                                      q.id,
                                      optionIndex,
                                      event.target.value
                                    )
                                  }
                                  aria-label={`Opción ${SJT_OPTION_LABEL(optionIndex)} del escenario ${idx + 1}`}
                                  className="min-h-24 w-full resize-y rounded-md border border-slate-200 bg-white px-2 py-2 text-xs leading-relaxed text-slate-800"
                                />
                              </label>
                              <div className="grid grid-cols-2 gap-2">
                                <label className="flex items-center justify-between gap-2 rounded-md bg-emerald-50 px-2 py-1 font-bold text-emerald-900">
                                  <span>MEJOR (0–2)</span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={2}
                                    step={1}
                                    value={q.bestPoints?.[optionIndex] ?? 0}
                                    onChange={(event) =>
                                      updateSituationalPoints(
                                        q.id,
                                        'best',
                                        optionIndex,
                                        Number(event.target.value)
                                      )
                                    }
                                    aria-label={`Puntos MEJOR para opción ${SJT_OPTION_LABEL(optionIndex)}, escenario ${idx + 1}`}
                                    className="w-14 rounded border border-emerald-200 bg-white px-1 py-1 text-center"
                                  />
                                </label>
                                <label className="flex items-center justify-between gap-2 rounded-md bg-rose-50 px-2 py-1 font-bold text-rose-900">
                                  <span>PEOR (0–2)</span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={2}
                                    step={1}
                                    value={q.worstPoints?.[optionIndex] ?? 0}
                                    onChange={(event) =>
                                      updateSituationalPoints(
                                        q.id,
                                        'worst',
                                        optionIndex,
                                        Number(event.target.value)
                                      )
                                    }
                                    aria-label={`Puntos PEOR para opción ${SJT_OPTION_LABEL(optionIndex)}, escenario ${idx + 1}`}
                                    className="w-14 rounded border border-rose-200 bg-white px-1 py-1 text-center"
                                  />
                                </label>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Save Exam Footer */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-5 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setEditingExamId(null)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl text-xs font-extrabold bg-red-600 hover:bg-red-500 text-white shadow-lg flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Guardar Prueba en Convocatoria</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
