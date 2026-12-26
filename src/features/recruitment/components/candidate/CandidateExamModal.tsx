import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  VacancyExam,
  ExamSubmission,
  ExamSubmissionAnswer,
  QuestionType,
} from '@/types/recruitment';
import { BRAND_ASSETS, COMPANY_NAME_ENV } from '@/features/recruitment/data/initialData';
import {
  LIKERT_OPTIONS,
  calculateMiniIpipScores,
  getSituationalProfileLabel,
  SJT_OPTION_LABEL,
  detectPsychometricExamCategory,
  getSituationalScoringReference,
  normalizeSituationalOption,
} from '@/features/recruitment/data/psychometricEvaluations';
import { playTone } from '@/utils/webAudio';
import {
  CheckCircle2,
  AlertCircle,
  Send,
  AlertTriangle,
  ShieldAlert,
  ClipboardCheck,
  Clock,
} from 'lucide-react';

interface CandidateExamModalProps {
  isOpen: boolean;
  exam: VacancyExam | null;
  onClose: () => void;
  onSubmitExam: (submission: ExamSubmission) => void;
}

const MAX_WARNINGS = 3;

export const CandidateExamModal: React.FC<CandidateExamModalProps> = ({
  isOpen,
  exam,
  onClose,
  onSubmitExam,
}) => {
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number[]>>({});
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [likertValues, setLikertValues] = useState<Record<string, number>>({});
  const [sjtSelections, setSjtSelections] = useState<
    Record<string, { best?: number; worst?: number }>
  >({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningsCount, setWarningsCount] = useState<number>(0);
  const [isWarningModalOpen, setIsWarningModalOpen] = useState<boolean>(false);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const durationMinutes =
    exam?.durationMinutes && exam.durationMinutes >= 1
      ? Math.floor(exam.durationMinutes)
      : 30;
  const [remainingSeconds, setRemainingSeconds] = useState<number>(durationMinutes * 60);

  // Refs to ensure auto-submit reads the latest registered answers without stale closures
  const selectedOptionsRef = useRef<Record<string, number[]>>({});
  const textAnswersRef = useRef<Record<string, string>>({});
  const likertValuesRef = useRef<Record<string, number>>({});
  const sjtSelectionsRef = useRef<
    Record<string, { best?: number; worst?: number }>
  >({});
  const warningsCountRef = useRef<number>(0);
  const hasSubmittedRef = useRef<boolean>(false);
  const lastWarningTimestampRef = useRef<number>(0);

  useEffect(() => {
    selectedOptionsRef.current = selectedOptions;
  }, [selectedOptions]);

  useEffect(() => {
    textAnswersRef.current = textAnswers;
  }, [textAnswers]);

  useEffect(() => {
    likertValuesRef.current = likertValues;
  }, [likertValues]);

  useEffect(() => {
    sjtSelectionsRef.current = sjtSelections;
  }, [sjtSelections]);

  const buildSubmission = useCallback(
    (
      currentExam: VacancyExam,
      currentSelected: Record<string, number[]>,
      currentText: Record<string, string>,
      currentLikert: Record<string, number>,
      currentSjt: Record<string, { best?: number; worst?: number }>,
      finalWarnings: number,
      autoSubmitted: boolean,
      autoSubmittedByTimeout = false
    ): ExamSubmission => {
      const currentExamCategory = detectPsychometricExamCategory(currentExam);
      if (currentExamCategory === 'mini_ipip') {
        const traitScores = calculateMiniIpipScores(
          currentLikert,
          currentExam.questions
        );
        let totalScore = 0;
        const answers: ExamSubmissionAnswer[] = currentExam.questions.map((q) => {
          const likertValue = currentLikert[q.id] || 0;
          totalScore += likertValue;
          return {
            questionId: q.id,
            selectedOptionIndexes: likertValue > 0 ? [likertValue - 1] : [],
            likertValue: likertValue > 0 ? likertValue : undefined,
            pointsAwarded: likertValue,
          };
        });
        return {
          examId: currentExam.id,
          examTitle: currentExam.title,
          answers,
          totalScore,
          maxScore: 100,
          needsManualReview: false,
          warningsCount: finalWarnings,
          autoSubmittedByWarnings: autoSubmitted,
          autoSubmittedByTimeout,
          traitScores,
        };
      }

      if (currentExamCategory === 'situational_judgment') {
        let totalScore = 0;
        const answers: ExamSubmissionAnswer[] = currentExam.questions.map((q) => {
          const selection = currentSjt[q.id] || {};
          const bestOptionIndex = selection.best;
          const worstOptionIndex = selection.worst;
          const scoringReference = getSituationalScoringReference(q);
          const bestPoints =
            bestOptionIndex !== undefined
              ? scoringReference?.bestPoints[bestOptionIndex] ?? 0
              : 0;
          const worstPoints =
            worstOptionIndex !== undefined
              ? scoringReference?.worstPoints[worstOptionIndex] ?? 0
              : 0;
          const pointsAwarded = bestPoints + worstPoints;
          totalScore += pointsAwarded;
          return {
            questionId: q.id,
            selectedOptionIndexes:
              bestOptionIndex !== undefined && worstOptionIndex !== undefined
                ? [bestOptionIndex, worstOptionIndex]
                : [],
            bestOptionIndex,
            worstOptionIndex,
            pointsAwarded,
          };
        });
        return {
          examId: currentExam.id,
          examTitle: currentExam.title,
          answers,
          totalScore,
          maxScore: 20,
          needsManualReview: false,
          warningsCount: finalWarnings,
          autoSubmittedByWarnings: autoSubmitted,
          autoSubmittedByTimeout,
          profileLabel: getSituationalProfileLabel(totalScore),
        };
      }

      const maxScore = currentExam.questions.reduce((sum, q) => sum + q.points, 0);
      let needsManualReview = false;
      let totalScore = 0;

      const answers: ExamSubmissionAnswer[] = currentExam.questions.map((q) => {
        if (q.type === 'open_text') {
          needsManualReview = true;
          return {
            questionId: q.id,
            textAnswer: (currentText[q.id] || '').trim(),
            pointsAwarded: 0,
          };
        }

        const picked = currentSelected[q.id] || [];
        const correct = q.correctOptionIndexes || [];
        let pointsAwarded = 0;

        if (q.type === 'single_choice') {
          if (picked.length === 1 && correct.includes(picked[0])) {
            pointsAwarded = q.points;
          }
        } else if (q.type === 'multiple_choice' && correct.length > 0) {
          const exactMatch =
            picked.length === correct.length && picked.every((idx) => correct.includes(idx));
          if (exactMatch) {
            pointsAwarded = q.points;
          } else {
            const correctHits = picked.filter((idx) => correct.includes(idx)).length;
            const wrongHits = picked.filter((idx) => !correct.includes(idx)).length;
            pointsAwarded = Math.max(
              0,
              Math.round(((correctHits - wrongHits) / correct.length) * q.points)
            );
          }
        }

        totalScore += pointsAwarded;
        return {
          questionId: q.id,
          selectedOptionIndexes: picked,
          pointsAwarded,
        };
      });

      return {
        examId: currentExam.id,
        examTitle: currentExam.title,
        answers,
        totalScore,
        maxScore,
        needsManualReview,
        warningsCount: finalWarnings,
        autoSubmittedByWarnings: autoSubmitted,
        autoSubmittedByTimeout,
      };
    },
    []
  );

  // Reset state whenever the exam modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedOptions({});
      setTextAnswers({});
      setLikertValues({});
      setSjtSelections({});
      setErrorMsg(null);
      setWarningsCount(0);
      setIsWarningModalOpen(false);
      setHasAcceptedTerms(false);
      setHasStarted(false);
      setRemainingSeconds(durationMinutes * 60);
      selectedOptionsRef.current = {};
      textAnswersRef.current = {};
      likertValuesRef.current = {};
      sjtSelectionsRef.current = {};
      warningsCountRef.current = 0;
      hasSubmittedRef.current = false;
      lastWarningTimestampRef.current = 0;
    } else {
      setHasAcceptedTerms(false);
      setHasStarted(false);
    }
  }, [isOpen, exam?.id, durationMinutes]);

  // Countdown timer when exam is active
  useEffect(() => {
    if (!isOpen || !exam || !hasStarted) return;

    const timer = window.setInterval(() => {
      if (hasSubmittedRef.current) {
        window.clearInterval(timer);
        return;
      }
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!hasSubmittedRef.current) {
            hasSubmittedRef.current = true;
            const timeoutSubmission = buildSubmission(
              exam,
              selectedOptionsRef.current,
              textAnswersRef.current,
              likertValuesRef.current,
              sjtSelectionsRef.current,
              warningsCountRef.current,
              false,
              true
            );
            onSubmitExam(timeoutSubmission);
            onClose();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isOpen, exam, hasStarted, buildSubmission, onSubmitExam, onClose]);

  // Proctoring: block Escape, warn on beforeunload, and count tab switches / window blur (max 3)
  useEffect(() => {
    if (!isOpen || !exam || !hasStarted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasSubmittedRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };

    const registerWarning = () => {
      if (hasSubmittedRef.current) return;

      const now = Date.now();
      // Debounce simultaneous visibilitychange + blur firing for the same exit action
      if (now - lastWarningTimestampRef.current < 400) return;
      lastWarningTimestampRef.current = now;

      const nextCount = warningsCountRef.current + 1;
      warningsCountRef.current = nextCount;
      setWarningsCount(nextCount);
      setIsWarningModalOpen(true);
      playTone({ frequency: 430, durationSeconds: 0.2, waveform: 'triangle', volume: 0.14 });

      if (nextCount >= MAX_WARNINGS) {
        hasSubmittedRef.current = true;
        const autoSubmission = buildSubmission(
          exam,
          selectedOptionsRef.current,
          textAnswersRef.current,
          likertValuesRef.current,
          sjtSelectionsRef.current,
          MAX_WARNINGS,
          true
        );
        onSubmitExam(autoSubmission);
        onClose();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        registerWarning();
      }
    };

    const handleWindowBlur = () => {
      registerWarning();
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [isOpen, exam, hasStarted, buildSubmission, onSubmitExam, onClose]);

  if (!isOpen || !exam) return null;
  const examCategory = detectPsychometricExamCategory(exam);

  const isQuestionAnswered = (questionId: string, questionType: QuestionType) => {
    if (examCategory === 'mini_ipip') {
      const value = likertValues[questionId];
      return Number.isInteger(value) && value >= 1 && value <= 5;
    }

    if (examCategory === 'situational_judgment') {
      const selection = sjtSelections[questionId];
      return (
        selection?.best !== undefined &&
        selection.worst !== undefined &&
        selection.best !== selection.worst
      );
    }

    if (questionType === 'open_text') return Boolean(textAnswers[questionId]?.trim());
    return (selectedOptions[questionId] || []).length > 0;
  };
  const answeredQuestionCount = exam.questions.filter((question) =>
    isQuestionAnswered(question.id, question.type)
  ).length;
  const totalQuestions = exam.questions.length;
  const progressPercent = totalQuestions
    ? Math.round((answeredQuestionCount / totalQuestions) * 100)
    : 0;
  const allQuestionsAnswered = totalQuestions > 0 && answeredQuestionCount === totalQuestions;

  const handleSingleChoice = (questionId: string, optionIdx: number) => {
    setSelectedOptions((prev) => ({ ...prev, [questionId]: [optionIdx] }));
    setErrorMsg(null);
  };

  const handleMultipleChoice = (questionId: string, optionIdx: number) => {
    setSelectedOptions((prev) => {
      const current = prev[questionId] || [];
      const next = current.includes(optionIdx)
        ? current.filter((i) => i !== optionIdx)
        : [...current, optionIdx].sort((a, b) => a - b);
      return { ...prev, [questionId]: next };
    });
    setErrorMsg(null);
  };

  const handleLikertChoice = (questionId: string, likertValue: number) => {
    setLikertValues((prev) => ({ ...prev, [questionId]: likertValue }));
    setErrorMsg(null);
  };

  const handleSjtChoice = (
    questionId: string,
    role: 'best' | 'worst',
    optionIndex: number
  ) => {
    setSjtSelections((prev) => {
      const current = prev[questionId] || {};
      if (role === 'best') {
        const best = current.best === optionIndex ? undefined : optionIndex;
        return {
          ...prev,
          [questionId]: {
            ...current,
            best,
            worst: current.worst === best ? undefined : current.worst,
          },
        };
      }
      const worst = current.worst === optionIndex ? undefined : optionIndex;
      return {
        ...prev,
        [questionId]: {
          ...current,
          worst,
          best: current.best === worst ? undefined : current.best,
        },
      };
    });
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasSubmittedRef.current) return;

    if (examCategory === 'mini_ipip') {
      const missing = exam.questions.find(
        (q) => !likertValues[q.id] || likertValues[q.id] < 1 || likertValues[q.id] > 5
      );
      if (missing) {
        setErrorMsg(
          'Por favor responde las 20 afirmaciones con una opción del 1 al 5.'
        );
        return;
      }
    } else if (examCategory === 'situational_judgment') {
      const incomplete = exam.questions.find((q) => {
        const selection = sjtSelections[q.id];
        return (
          !selection ||
          selection.best === undefined ||
          selection.worst === undefined ||
          selection.best === selection.worst
        );
      });
      if (incomplete) {
        setErrorMsg(
          'Selecciona una opción MEJOR y una opción PEOR distinta en cada escenario.'
        );
        return;
      }
    } else {
      for (const q of exam.questions) {
        if (q.type === 'open_text') {
          if (!textAnswers[q.id]?.trim()) {
            setErrorMsg('Por favor responde todas las preguntas antes de enviar la prueba.');
            return;
          }
        } else {
          const picked = selectedOptions[q.id] || [];
          if (picked.length === 0) {
            setErrorMsg('Por favor selecciona al menos una opción en cada pregunta.');
            return;
          }
        }
      }
    }

    hasSubmittedRef.current = true;
    const submission = buildSubmission(
      exam,
      selectedOptions,
      textAnswers,
      likertValues,
      sjtSelections,
      warningsCountRef.current,
      false
    );
    onSubmitExam(submission);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {!hasStarted ? (
          <div className="relative z-[90] flex flex-col flex-1 min-h-0">
            <div className="shrink-0 border-b border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <span className="rounded-xl border border-red-200 bg-red-50 p-3 text-[#D60000]">
                  <ClipboardCheck className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="inline-flex rounded bg-[#D60000] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white">
                    Antes de comenzar
                  </span>
                  <h2 className="mt-2.5 text-xl font-extrabold text-slate-900 sm:text-2xl">
                    Condiciones de Evaluación
                  </h2>
                  <p className="mt-1 text-base font-bold text-[#D60000] sm:text-lg">{exam.title}</p>
                  <p className="mt-1 text-sm font-medium text-slate-500 flex flex-wrap items-center gap-3">
                    <span>
                      {exam.questions.length}{' '}
                      {examCategory === 'situational_judgment'
                        ? exam.questions.length === 1 ? 'escenario' : 'escenarios'
                        : exam.questions.length === 1 ? 'pregunta' : 'preguntas'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-extrabold text-blue-800">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      Tiempo límite: {durationMinutes} {durationMinutes === 1 ? 'minuto' : 'minutos'}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto bg-[#f7f7f7] p-6 sm:p-8">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">Reglas de la prueba</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-700 sm:text-base">
                  {examCategory === 'situational_judgment'
                    ? 'En cada escenario, selecciona una opción MEJOR y una opción PEOR distintas. No puedes elegir la misma opción para ambas.'
                    : examCategory === 'mini_ipip'
                      ? 'Responde cada afirmación usando la escala del 1 al 5. Completa todas las afirmaciones antes de enviar.'
                      : 'Responde todas las preguntas y revisa tus respuestas antes de enviar la evaluación.'}
                </p>
              </section>

              <section className="rounded-2xl border-2 border-red-200 bg-red-50 p-5 sm:p-6">
                <h3 className="flex items-center gap-2 text-base font-extrabold text-[#D60000] sm:text-lg">
                  <ShieldAlert className="h-5 w-5 shrink-0" />
                  Reglas de supervisión
                </h3>
                <ul className="mt-3 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-red-950 sm:text-base">
                  <li>Se permiten como máximo {MAX_WARNINGS} advertencias por cambio de pestaña o pérdida del foco de la ventana.</li>
                  <li>La tecla Escape está bloqueada mientras la evaluación está en curso.</li>
                  <li>Si intentas recargar o salir de la página, el navegador mostrará un aviso.</li>
                  <li>Al alcanzar la {MAX_WARNINGS}.ª advertencia, las respuestas se enviarán y la evaluación se cerrará automáticamente.</li>
                </ul>
              </section>

              <label className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 text-sm font-semibold text-slate-800 sm:text-base">
                <input
                  type="checkbox"
                  checked={hasAcceptedTerms}
                  onChange={(event) => setHasAcceptedTerms(event.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 accent-[#D60000]"
                />
                <span>Acepto las condiciones de evaluación y supervisión.</span>
              </label>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-6 py-4 sm:px-8 sm:py-5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
              >
                Cancelar / Volver
              </button>
              <button
                type="button"
                disabled={!hasAcceptedTerms}
                onClick={() => setHasStarted(true)}
                className="rounded-xl bg-[#D60000] px-6 py-3 text-sm font-extrabold text-white shadow-md transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                Comenzar Evaluación
              </button>
            </div>
          </div>
        ) : (
          <>
        {/* Corporate Light Header (No close button during active exam) */}
        <div className="shrink-0 bg-white text-slate-900 p-5 sm:p-7 border-b border-slate-200 flex flex-wrap items-start justify-between gap-4 sm:gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <img
                src={BRAND_ASSETS.isotipo}
                alt={COMPANY_NAME_ENV}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-md object-contain"
              />
              <span className="px-2.5 py-0.5 rounded bg-[#D60000] text-white text-[10px] font-extrabold uppercase tracking-wider">
                Evaluación Técnica en Curso
              </span>
              <span className="text-xs text-slate-500 font-semibold">
                {exam.questions.length} pregunta(s)
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">{exam.title}</h2>
            {exam.description && <p className="text-xs text-slate-600">{exam.description}</p>}
          </div>

          <div className="shrink-0 flex flex-wrap items-center gap-2.5">
            <div
              aria-live="polite"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold tabular-nums ${
                remainingSeconds <= 120
                  ? 'bg-red-100 border-red-300 text-[#D60000] animate-pulse'
                  : 'bg-blue-50 border-blue-200 text-blue-900'
              }`}
              title="Tiempo restante"
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>
                {String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:
                {String(remainingSeconds % 60).padStart(2, '0')}
              </span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700">
              <ShieldAlert className="w-3.5 h-3.5 text-[#D60000]" />
              <span>Modo supervisado</span>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <form
          id="candidate-exam-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 bg-slate-50"
        >
          <section
            aria-label="Progreso de respuestas"
            aria-live="polite"
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-800">Progreso de respuestas</span>
              <span className={`text-xs font-bold ${allQuestionsAnswered ? 'text-emerald-700' : 'text-amber-700'}`}>
                {allQuestionsAnswered ? 'Completa' : `Pendientes: ${totalQuestions - answeredQuestionCount}`}
              </span>
              <span className="text-xs font-extrabold text-slate-700">
                {answeredQuestionCount} / {totalQuestions} respondidas
              </span>
            </div>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={totalQuestions}
              aria-valuenow={answeredQuestionCount}
              aria-label={`${answeredQuestionCount} de ${totalQuestions} preguntas respondidas`}
            >
              <div
                className={`h-full rounded-full transition-all ${allQuestionsAnswered ? 'bg-emerald-600' : 'bg-[#D60000]'}`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </section>

          {/* Warning Alert Banner for Warnings 1 & 2 */}
          {warningsCount > 0 && warningsCount < MAX_WARNINGS && (
            <div
              role="alert"
              aria-live="assertive"
              className="sticky top-0 z-30 flex items-start gap-4 rounded-2xl border-2 border-red-900 bg-[#D60000] p-4 text-white shadow-lg sm:gap-5 sm:p-5"
            >
              <AlertTriangle className="mt-0.5 h-7 w-7 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-sm font-extrabold sm:text-base">
                    Advertencia de supervisión
                  </strong>
                  <span className="rounded-lg border border-white/50 bg-white px-3 py-1 text-lg font-black leading-none text-[#D60000] sm:text-xl">
                    {warningsCount} / {MAX_WARNINGS}
                  </span>
                </div>
                <p className="text-xs font-semibold leading-relaxed sm:text-sm">
                  No salgas de la evaluación hasta enviarla. Al alcanzar {MAX_WARNINGS} advertencias,
                  la evaluación se enviará y cerrará automáticamente.
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-900 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#D60000] shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {examCategory === 'mini_ipip' &&
            exam.questions.map((q, idx) => {
              const selectedValue = likertValues[q.id];
              const isAnswered = isQuestionAnswered(q.id, q.type);
              const likertOptions =
                q.options?.length === LIKERT_OPTIONS.length
                  ? q.options
                  : LIKERT_OPTIONS;
              return (
                <div
                  key={q.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-block px-2.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                        Escala Likert 1–5
                      </span>
                      <span className={`text-[10px] font-extrabold ${isAnswered ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {isAnswered ? `Respondida · ${selectedValue}/5` : 'Pendiente'}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 leading-relaxed">
                      {idx + 1}. {q.text}
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    {likertOptions.map((label, optionIndex) => {
                      const value = optionIndex + 1;
                      const checked = selectedValue === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => handleLikertChoice(q.id, value)}
                          aria-pressed={checked}
                          aria-label={`${value}: ${label}`}
                          className={`min-h-16 px-2 py-2.5 rounded-xl border text-[10px] sm:text-[11px] font-bold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            checked
                              ? 'bg-red-50 border-[#D60000] text-red-950'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                              checked
                                ? 'bg-[#D60000] border-[#D60000] text-white'
                                : 'bg-white border-slate-400'
                            }`}
                          >
                            {checked && <CheckCircle2 className="w-3 h-3" />}
                          </span>
                          <span>{value}</span>
                          <span className="leading-tight text-center">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

          {examCategory === 'situational_judgment' &&
            exam.questions.map((q, idx) => {
              const selection = sjtSelections[q.id] || {};
              const isAnswered = isQuestionAnswered(q.id, q.type);
              return (
                <div
                  key={q.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-block px-2.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                        Escenario {idx + 1} · Mejor / Peor
                      </span>
                      <span className={`text-[10px] font-extrabold ${isAnswered ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {isAnswered ? 'Respondido' : 'Pendiente'}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 leading-relaxed">
                      {q.text.split('\n\n')[0]}
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {(q.options || []).map((option, optionIndex) => {
                      const isBest = selection.best === optionIndex;
                      const isWorst = selection.worst === optionIndex;
                      return (
                        <div
                          key={optionIndex}
                          className={`grid grid-cols-1 lg:grid-cols-[1fr_auto_auto] items-stretch gap-2 p-2.5 rounded-xl border ${
                            isBest
                              ? 'border-emerald-300 bg-emerald-50'
                              : isWorst
                                ? 'border-red-300 bg-red-50'
                                : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 text-xs text-slate-800 font-semibold leading-relaxed self-center">
                            <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-extrabold text-slate-600 border border-slate-200 shrink-0">
                              {SJT_OPTION_LABEL(optionIndex)}
                            </span>
                            <span>{normalizeSituationalOption(option)}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSjtChoice(q.id, 'best', optionIndex)}
                            disabled={isWorst}
                            aria-pressed={isBest}
                            title={isWorst ? 'Desmarca PEOR en esta opción antes de elegirla como MEJOR.' : undefined}
                            className={`px-3 py-2 rounded-lg text-[11px] font-extrabold border transition-colors ${
                              isBest
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : isWorst
                                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                                  : 'bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-50 cursor-pointer'
                            }`}
                          >
                            {isBest ? '✓ MEJOR' : 'Marcar MEJOR'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSjtChoice(q.id, 'worst', optionIndex)}
                            disabled={isBest}
                            aria-pressed={isWorst}
                            title={isBest ? 'Desmarca MEJOR en esta opción antes de elegirla como PEOR.' : undefined}
                            className={`px-3 py-2 rounded-lg text-[11px] font-extrabold border transition-colors ${
                              isWorst
                                ? 'bg-[#D60000] border-[#D60000] text-white'
                                : isBest
                                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                                  : 'bg-white border-red-300 text-red-700 hover:bg-red-50 cursor-pointer'
                            }`}
                          >
                            {isWorst ? '✓ PEOR' : 'Marcar PEOR'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <div aria-live="polite" className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-800 border border-emerald-200">
                      MEJOR: {selection.best !== undefined ? SJT_OPTION_LABEL(selection.best) : 'Pendiente'}
                    </span>
                    <span className="rounded-lg bg-red-50 px-2.5 py-1 text-red-800 border border-red-200">
                      PEOR: {selection.worst !== undefined ? SJT_OPTION_LABEL(selection.worst) : 'Pendiente'}
                    </span>
                    <span className="text-slate-500">Una opción no puede ocupar ambos roles.</span>
                  </div>
                </div>
              );
            })}

          {!examCategory &&
          exam.questions.map((q, idx) => {
            const picked = selectedOptions[q.id] || [];
            const isAnswered = isQuestionAnswered(q.id, q.type);

            return (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
              >
                <div className="space-y-1.5">
                  <span className="inline-block px-2.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                    {q.type === 'single_choice'
                      ? 'Selección única'
                      : q.type === 'multiple_choice'
                      ? 'Selección múltiple'
                      : 'Respuesta abierta'}
                  </span>
                  <span className={`ml-2 text-[10px] font-extrabold ${isAnswered ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {isAnswered ? 'Respondida' : 'Pendiente'}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 leading-relaxed">
                    {idx + 1}. {q.text}
                  </h3>
                </div>

                {q.type === 'open_text' ? (
                  <textarea
                    rows={4}
                    value={textAnswers[q.id] || ''}
                    onChange={(e) => {
                      setTextAnswers((prev) => ({ ...prev, [q.id]: e.target.value }));
                      setErrorMsg(null);
                    }}
                    placeholder="Escribe aquí tu respuesta detallada..."
                    className="w-full p-3.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-red-500 focus:bg-white"
                  />
                ) : (
                  <div
                    className="space-y-2.5"
                    role={q.type === 'single_choice' ? 'radiogroup' : 'group'}
                    aria-label={`Opciones de la pregunta ${idx + 1}`}
                  >
                    {(q.options || []).map((opt, optIdx) => {
                      const isChecked = picked.includes(optIdx);
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          aria-pressed={isChecked}
                          aria-label={`${isChecked ? 'Seleccionada: ' : ''}${opt}`}
                          onClick={() =>
                            q.type === 'single_choice'
                              ? handleSingleChoice(q.id, optIdx)
                              : handleMultipleChoice(q.id, optIdx)
                          }
                          className={`w-full text-left px-4 py-3 rounded-xl border text-xs font-semibold flex items-center gap-3.5 transition-all cursor-pointer ${
                            isChecked
                              ? 'bg-red-50 border-[#D60000] text-red-950 shadow-xs'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 flex items-center justify-center border shrink-0 ${
                              q.type === 'single_choice' ? 'rounded-full' : 'rounded'
                            } ${
                              isChecked
                                ? 'bg-[#D60000] border-[#D60000] text-white'
                                : 'bg-white border-slate-400'
                            }`}
                          >
                            {isChecked && <CheckCircle2 className="w-3 h-3" />}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </form>

        {/* Fixed Footer (Exit disabled during exam) */}
        <div className="shrink-0 px-5 sm:px-7 py-4 sm:py-5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold text-slate-700">
              {answeredQuestionCount}/{totalQuestions} preguntas respondidas
            </p>
            <p className="text-[10px] font-semibold text-slate-500">
              No abandones esta ventana hasta finalizar ({warningsCount}/{MAX_WARNINGS} advertencias).
            </p>
          </div>

          <button
            type="submit"
            form="candidate-exam-form"
            disabled={!allQuestionsAnswered}
            title={!allQuestionsAnswered ? 'Completa todas las respuestas antes de enviar.' : undefined}
            className="px-6 py-2.5 rounded-xl text-xs font-extrabold bg-[#D60000] hover:bg-red-700 text-white shadow-md flex items-center gap-2 cursor-pointer shrink-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#D60000]"
          >
            <Send className="w-4 h-4" />
            <span>{allQuestionsAnswered ? 'Enviar Respuestas' : 'Completa todas las respuestas'}</span>
          </button>
        </div>
          </>
        )}
      </div>

      {isWarningModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="proctoring-warning-title"
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full max-w-md rounded-3xl bg-white border-2 border-[#D60000] shadow-2xl overflow-hidden">
              <div className="bg-[#D60000] px-6 py-4 text-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-6 h-6 shrink-0" />
                  <h3 id="proctoring-warning-title" className="text-base font-extrabold">
                    Advertencia de supervisión
                  </h3>
                </div>
                <span className="rounded-lg bg-white px-3 py-1 text-base font-black text-[#D60000] leading-none">
                  {warningsCount} / {MAX_WARNINGS}
                </span>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-sm font-semibold text-slate-800 leading-relaxed">
                  {warningsCount >= MAX_WARNINGS
                    ? 'Se alcanzó el límite de advertencias. Tus respuestas se están enviando automáticamente y la evaluación se cerrará.'
                    : `Se detectó un cambio de pestaña o pérdida de foco de la ventana. Al alcanzar ${MAX_WARNINGS} advertencias, la evaluación se enviará y cerrará automáticamente.`}
                </p>

                <div className="flex justify-end pt-1">
                  {warningsCount >= MAX_WARNINGS ? (
                    <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 text-[#D60000] text-xs font-extrabold">
                      Enviando evaluación...
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsWarningModalOpen(false)}
                      className="px-5 py-2.5 rounded-xl bg-[#D60000] hover:bg-red-700 text-white text-sm font-extrabold cursor-pointer shadow-sm"
                    >
                      Entendido, continuar evaluación
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
