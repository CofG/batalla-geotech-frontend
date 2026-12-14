import React, { useState, useEffect, useRef, useCallback } from 'react';
import { VacancyExam, ExamSubmission, ExamSubmissionAnswer } from '../../src/types/recruitment';
import { BRAND_ASSETS, COMPANY_NAME_ENV } from '../../data/initialData';
import { CheckCircle2, AlertCircle, Send, AlertTriangle, ShieldAlert } from 'lucide-react';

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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningsCount, setWarningsCount] = useState<number>(0);

  // Refs to ensure auto-submit reads the latest registered answers without stale closures
  const selectedOptionsRef = useRef<Record<string, number[]>>({});
  const textAnswersRef = useRef<Record<string, string>>({});
  const warningsCountRef = useRef<number>(0);
  const hasSubmittedRef = useRef<boolean>(false);
  const lastWarningTimestampRef = useRef<number>(0);

  useEffect(() => {
    selectedOptionsRef.current = selectedOptions;
  }, [selectedOptions]);

  useEffect(() => {
    textAnswersRef.current = textAnswers;
  }, [textAnswers]);

  const buildSubmission = useCallback(
    (
      currentExam: VacancyExam,
      currentSelected: Record<string, number[]>,
      currentText: Record<string, string>,
      finalWarnings: number,
      autoSubmitted: boolean
    ): ExamSubmission => {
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
      };
    },
    []
  );

  // Reset state whenever the exam modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedOptions({});
      setTextAnswers({});
      setErrorMsg(null);
      setWarningsCount(0);
      selectedOptionsRef.current = {};
      textAnswersRef.current = {};
      warningsCountRef.current = 0;
      hasSubmittedRef.current = false;
      lastWarningTimestampRef.current = 0;
    }
  }, [isOpen, exam?.id]);

  // Proctoring: block Escape, warn on beforeunload, and count tab switches / window blur (max 3)
  useEffect(() => {
    if (!isOpen || !exam) return;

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

      if (nextCount >= MAX_WARNINGS) {
        hasSubmittedRef.current = true;
        const autoSubmission = buildSubmission(
          exam,
          selectedOptionsRef.current,
          textAnswersRef.current,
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
  }, [isOpen, exam, buildSubmission, onSubmitExam, onClose]);

  if (!isOpen || !exam) return null;

  const handleSingleChoice = (questionId: string, optionIdx: number) => {
    setSelectedOptions((prev) => ({ ...prev, [questionId]: [optionIdx] }));
  };

  const handleMultipleChoice = (questionId: string, optionIdx: number) => {
    setSelectedOptions((prev) => {
      const current = prev[questionId] || [];
      const next = current.includes(optionIdx)
        ? current.filter((i) => i !== optionIdx)
        : [...current, optionIdx].sort((a, b) => a - b);
      return { ...prev, [questionId]: next };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasSubmittedRef.current) return;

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

    hasSubmittedRef.current = true;
    const submission = buildSubmission(
      exam,
      selectedOptions,
      textAnswers,
      warningsCountRef.current,
      false
    );
    onSubmitExam(submission);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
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

          <div className="shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700">
            <ShieldAlert className="w-3.5 h-3.5 text-[#D60000]" />
            <span>Modo supervisado</span>
          </div>
        </div>

        {/* Scrollable Body */}
        <form
          id="candidate-exam-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 bg-slate-50"
        >
          {/* Warning Alert Banner for Warnings 1 & 2 */}
          {warningsCount > 0 && warningsCount < MAX_WARNINGS && (
            <div className="bg-red-50 border-2 border-[#D60000] text-red-950 p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2.5 shadow-sm">
              <AlertTriangle className="w-5 h-5 text-[#D60000] shrink-0" />
              <span>
                Advertencia {warningsCount} de {MAX_WARNINGS}: no salgas de la evaluación hasta enviarla. Al alcanzar 3 advertencias se enviará y cerrará automáticamente.
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-900 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#D60000] shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {exam.questions.map((q, idx) => {
            const picked = selectedOptions[q.id] || [];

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
                  <h3 className="text-sm font-bold text-slate-900 leading-relaxed">
                    {idx + 1}. {q.text}
                  </h3>
                </div>

                {q.type === 'open_text' ? (
                  <textarea
                    rows={4}
                    value={textAnswers[q.id] || ''}
                    onChange={(e) =>
                      setTextAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder="Escribe aquí tu respuesta detallada..."
                    className="w-full p-3.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-red-500 focus:bg-white"
                  />
                ) : (
                  <div className="space-y-2.5">
                    {(q.options || []).map((opt, optIdx) => {
                      const isChecked = picked.includes(optIdx);
                      return (
                        <button
                          key={optIdx}
                          type="button"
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
          <span className="text-[11px] font-semibold text-slate-500">
            No abandones esta ventana hasta finalizar ({warningsCount}/{MAX_WARNINGS} advertencias).
          </span>

          <button
            type="submit"
            form="candidate-exam-form"
            className="px-6 py-2.5 rounded-xl text-xs font-extrabold bg-[#D60000] hover:bg-red-700 text-white shadow-md flex items-center gap-2 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>Enviar Respuestas</span>
          </button>
        </div>
      </div>
    </div>
  );
};
