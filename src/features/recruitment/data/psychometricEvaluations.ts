import { ExamCategory, ExamQuestion, VacancyExam } from '@/types/recruitment';

export const LIKERT_OPTIONS = [
  'Totalmente en desacuerdo',
  'En desacuerdo',
  'Neutral',
  'De acuerdo',
  'Totalmente de acuerdo',
] as const;

export type TraitKey =
  | 'neuroticism'
  | 'extraversion'
  | 'conscientiousness'
  | 'openness'
  | 'agreeableness';

export interface TraitScore {
  trait: TraitKey;
  label: string;
  score: number;
  maxScore: number;
  band: 'Bajo' | 'Medio' | 'Alto';
  interpretation: string;
}

const MINI_IPIP_ITEMS: Array<{ id: string; text: string; trait: TraitKey }> = [
  { id: 'mini-1', text: 'Me enfado fácilmente.', trait: 'neuroticism' },
  { id: 'mini-2', text: 'Soy extrovertido/a, sociable.', trait: 'extraversion' },
  { id: 'mini-3', text: 'Soy una persona confiable, cumplo con mis deberes.', trait: 'conscientiousness' },
  { id: 'mini-4', text: 'Tengo una imaginación activa.', trait: 'openness' },
  { id: 'mini-5', text: 'Me gusta cooperar con los demás.', trait: 'agreeableness' },
  { id: 'mini-6', text: 'Me siento triste con frecuencia.', trait: 'neuroticism' },
  { id: 'mini-7', text: 'Me gusta estar rodeado/a de gente.', trait: 'extraversion' },
  { id: 'mini-8', text: 'Soy meticuloso/a con los detalles.', trait: 'conscientiousness' },
  { id: 'mini-9', text: 'Tengo interés por ideas nuevas y diferentes.', trait: 'openness' },
  { id: 'mini-10', text: 'Confío en los demás.', trait: 'agreeableness' },
  { id: 'mini-11', text: 'Me estreso con facilidad.', trait: 'neuroticism' },
  { id: 'mini-12', text: 'Me siento cómodo/a hablando con la gente.', trait: 'extraversion' },
  { id: 'mini-13', text: 'Soy organizado/a y planificado/a.', trait: 'conscientiousness' },
  { id: 'mini-14', text: 'Tengo una mente abierta.', trait: 'openness' },
  { id: 'mini-15', text: 'Siento compasión por los demás.', trait: 'agreeableness' },
  { id: 'mini-16', text: 'Me siento inseguro/a a menudo.', trait: 'neuroticism' },
  { id: 'mini-17', text: 'Soy el alma de la fiesta.', trait: 'extraversion' },
  { id: 'mini-18', text: 'Termino lo que empiezo.', trait: 'conscientiousness' },
  { id: 'mini-19', text: 'Valoro la creatividad.', trait: 'openness' },
  { id: 'mini-20', text: 'Me preocupo por los sentimientos de los demás.', trait: 'agreeableness' },
];

type PsychometricExamCategory = Extract<
  ExamCategory,
  'mini_ipip' | 'situational_judgment'
>;

const normalizeTemplateText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^\d+[\.\)]\s*/, '')
    .trim();

const MINI_IPIP_ITEM_TEXTS = new Set(
  MINI_IPIP_ITEMS.map((item) => normalizeTemplateText(item.text))
);

export function detectPsychometricExamCategory(
  exam: Pick<VacancyExam, 'id' | 'title' | 'examCategory' | 'questions'>
): PsychometricExamCategory | undefined {
  if (
    exam.examCategory === 'mini_ipip' ||
    exam.examCategory === 'situational_judgment'
  ) {
    return exam.examCategory;
  }

  const templateIdentity = normalizeTemplateText(`${exam.id} ${exam.title}`);
  if (/mini[-\s]?ipip/.test(templateIdentity)) return 'mini_ipip';
  if (
    templateIdentity.includes('juicio situacional') ||
    templateIdentity.includes('situational judgment')
  ) {
    return 'situational_judgment';
  }

  const isMiniIpipStructure =
    exam.questions.length === 20 &&
    exam.questions.every(
      (question) =>
        question.type === 'single_choice' &&
        question.options?.length === LIKERT_OPTIONS.length
    ) &&
    (exam.questions.every((question) =>
      MINI_IPIP_ITEM_TEXTS.has(normalizeTemplateText(question.text))
    ) ||
      exam.questions.every((question) => /^mini-(?:[1-9]|1\d|20)$/i.test(question.id)) ||
      MINI_IPIP_TRAIT_GROUPS.every(
        (group) =>
          exam.questions.filter((question) => question.trait === group.trait).length === 4
      ));
  if (isMiniIpipStructure) return 'mini_ipip';

  const isSituationalJudgmentStructure =
    exam.questions.length === 5 &&
    exam.questions.every(
      (question) =>
        question.options?.length === 4 &&
        (/^es[1-5]$/i.test(question.id) ||
          /\bES[1-5]\s*[-:]/i.test(question.text) ||
          (question.bestPoints !== undefined && question.worstPoints !== undefined))
    );
  if (isSituationalJudgmentStructure) return 'situational_judgment';

  return undefined;
}

export const MINI_IPIP_EXAM: VacancyExam = {
  id: 'exam-mini-ipip',
  examCategory: 'mini_ipip',
  title: 'Mini-IPIP - Cuestionario de Personalidad (Big Five)',
  description: '20 afirmaciones en escala Likert de 1 a 5.',
  isEnabled: true,
  questions: MINI_IPIP_ITEMS.map((item) => ({
    id: item.id,
    text: item.text,
    type: 'single_choice',
    options: [...LIKERT_OPTIONS],
    points: 1,
    trait: item.trait,
  })),
};

const TRAIT_LABELS: Record<TraitKey, string> = {
  neuroticism: 'Neuroticismo',
  extraversion: 'Extraversión',
  conscientiousness: 'Responsabilidad',
  openness: 'Apertura',
  agreeableness: 'Amabilidad',
};

const TRAIT_ORDER: TraitKey[] = [
  'neuroticism',
  'extraversion',
  'conscientiousness',
  'openness',
  'agreeableness',
];

export const MINI_IPIP_TRAIT_GROUPS = TRAIT_ORDER.map((trait) => ({
  trait,
  label: TRAIT_LABELS[trait],
  itemNumbers: MINI_IPIP_ITEMS
    .filter((item) => item.trait === trait)
    .map((item) => Number(item.id.slice('mini-'.length))),
}));

export function getMiniIpipTraitForQuestion(
  question: ExamQuestion
): TraitKey | undefined {
  if (question.trait) return question.trait;
  const item = MINI_IPIP_ITEMS.find(
    (candidate) =>
      candidate.id === question.id ||
      normalizeTemplateText(candidate.text) === normalizeTemplateText(question.text)
  );
  return item?.trait;
}

export const MINI_IPIP_SCORE_BANDS = [
  { min: 4, max: 8, band: 'Bajo' },
  { min: 9, max: 14, band: 'Medio' },
  { min: 15, max: 20, band: 'Alto' },
] as const;

export const SITUATIONAL_SCORE_BANDS = [
  {
    min: 15,
    max: 20,
    label: 'Alto criterio situacional',
    description:
      'Responde con asertividad, transparencia, orden operativo y buen manejo de límites o ambigüedad en la mayoría de escenarios.',
  },
  {
    min: 9,
    max: 14,
    label: 'Criterio intermedio / mixto',
    description:
      'Acertó en varios escenarios, pero muestra vacíos puntuales; conviene profundizar en entrevista.',
  },
  {
    min: 0,
    max: 8,
    label: 'Riesgo / baja alineación',
    description:
      'Tiende a respuestas reactivas, poco transparentes o que generan fricción o retrabajo operativo.',
  },
] as const;

function getBand(score: number): 'Bajo' | 'Medio' | 'Alto' {
  const scoreBand = MINI_IPIP_SCORE_BANDS.find(
    (band) => score >= band.min && score <= band.max
  );
  return scoreBand?.band || (score < 9 ? 'Bajo' : 'Alto');
}

function getTraitInterpretation(trait: TraitKey, band: 'Bajo' | 'Medio' | 'Alto'): string {
  const interpretations: Record<TraitKey, Record<'Bajo' | 'Medio' | 'Alto', string>> = {
    neuroticism: {
      Bajo: 'Mayor estabilidad emocional y menor tendencia a preocuparse.',
      Medio: 'Respuesta emocional variable según el contexto.',
      Alto: 'Mayor sensibilidad emocional y tendencia a experimentar tensión.',
    },
    extraversion: {
      Bajo: 'Preferencia orientativa por entornos más tranquilos o íntimos.',
      Medio: 'Equilibrio orientativo entre interacción y momentos reservados.',
      Alto: 'Mayor orientación a la interacción, sociabilidad y energía grupal.',
    },
    conscientiousness: {
      Bajo: 'Puede requerir mayor estructura y apoyo en organización y seguimiento.',
      Medio: 'Organización y cumplimiento adecuados, con variación posible.',
      Alto: 'Fuerte orientación a la organización, planificación y cumplimiento.',
    },
    openness: {
      Bajo: 'Preferencia orientativa por lo conocido y procedimientos establecidos.',
      Medio: 'Apertura variable según la familiaridad del contexto.',
      Alto: 'Fuerte interés por ideas nuevas, creatividad y experiencias diversas.',
    },
    agreeableness: {
      Bajo: 'Mayor orientación a sostener posiciones propias y confrontar desacuerdos.',
      Medio: 'Equilibrio orientativo entre cooperación y defensa de intereses.',
      Alto: 'Fuerte tendencia a cooperar, confiar y considerar a los demás.',
    },
  };
  return interpretations[trait][band];
}

export function calculateMiniIpipScores(
  likertValues: Record<string, number>,
  questions: ExamQuestion[] = MINI_IPIP_EXAM.questions
): TraitScore[] {
  return TRAIT_ORDER.map((trait) => {
    const score = questions.reduce((sum, question) => {
      const questionTrait = getMiniIpipTraitForQuestion(question);
      return questionTrait === trait
        ? sum + (likertValues[question.id] || 0)
        : sum;
    }, 0);
    const band = getBand(score);
    return {
      trait,
      label: TRAIT_LABELS[trait],
      score,
      maxScore: 20,
      band,
      interpretation: getTraitInterpretation(trait, band),
    };
  });
}

const SJT_OPTIONS = ['A', 'B', 'C', 'D'] as const;

function situationalQuestion(
  id: string,
  text: string,
  context: string,
  options: string[],
  bestPoints: Record<number, number>,
  worstPoints: Record<number, number>
): ExamQuestion {
  return {
    id,
    text: `${context}\n\n${text}`,
    type: 'single_choice',
    options: options.map(normalizeSituationalOption),
    points: 4,
    bestPoints,
    worstPoints,
  };
}

export const SITUATIONAL_JUDGMENT_EXAM: VacancyExam = {
  id: 'exam-situational-judgment',
  examCategory: 'situational_judgment',
  title: 'Evaluación de Juicio Situacional',
  description: 'Cinco escenarios. Selecciona una opción MEJOR y una opción PEOR distinta para cada uno.',
  isEnabled: true,
  questions: [
    situationalQuestion(
      'es1',
      'A: Respondo con el mismo tono sarcástico señalando los errores que ha tenido su área últimamente para que vea cómo se siente.\nB: Mantengo la calma en la reunión, pido concretar qué parte de la metodología le genera dudas para revisarla con datos y propongo continuar el detalle en una reunión breve aparte si hace falta.\nC: Me desconecto de la conversación, dejo de participar el resto de la reunión y luego me quejo por privado con otros compañeros sobre su actitud.\nD: Interrumpo bruscamente y exijo que se disculpe en ese momento antes de seguir hablando del tema.',
      'ES1 - Resolución de conflictos interpersonales: Durante una reunión de coordinación, un colega de otra área cuestiona en voz alta y de forma sarcástica la metodología de tu equipo frente a varias personas, diciendo que "siempre complican lo que es simple". Sientes que el comentario es injusto y genera tensión en la sala.',
      [
        'A: Respondo con el mismo tono sarcástico señalando los errores que ha tenido su área últimamente para que vea cómo se siente.',
        'B: Mantengo la calma en la reunión, pido concretar qué parte de la metodología le genera dudas para revisarla con datos y propongo continuar el detalle en una reunión breve aparte si hace falta.',
        'C: Me desconecto de la conversación, dejo de participar el resto de la reunión y luego me quejo por privado con otros compañeros sobre su actitud.',
        'D: Interrumpo bruscamente y exijo que se disculpe en ese momento antes de seguir hablando del tema.',
      ],
      { 1: 2 },
      { 0: 2, 3: 1, 2: 1 }
    ),
    situationalQuestion(
      'es2',
      'A: Le indico con claridad cuánto tiempo real me falta; si es un cierre breve (15-20 minutos), lo termino para cumplir con lo acordado; si requiere mucho más tiempo, le muestro el avance logrado y propongo cerrarlo a primera hora mañana.\nB: Acepto quedarme el tiempo que haga falta hasta dejarlo al 100% hoy mismo, sin cuestionar el horario, para demostrar compromiso y evitar dar explicaciones sobre por qué no alcancé a terminarlo.\nC: Le agradezco la confianza, le explico amablemente que por compromisos personales debo retirarme a mi hora y le aseguro que mañana temprano retomaré la tarea como primera prioridad.\nD: Envío de inmediato lo que tengo avanzado hasta ese momento para cumplir con la entrega dentro de mi horario, dejando pendientes los últimos ajustes para revisarlos al día siguiente.',
      'ES2 - Gestión del tiempo, transparencia y cierre de tareas: Llega tu hora de salida y aún te falta terminar una tarea importante que debía quedar lista hoy, porque te tomó más tiempo de lo previsto. Tu líder te escribe pidiendo que te quedes un rato más para cerrarla hoy mismo, pero sabes que en la empresa esas horas adicionales no son remuneradas ni compensadas.',
      [
        'A: Le indico con claridad cuánto tiempo real me falta; si es un cierre breve (15-20 minutos), lo termino para cumplir con lo acordado; si requiere mucho más tiempo, le muestro el avance logrado y propongo cerrarlo a primera hora mañana.',
        'B: Acepto quedarme el tiempo que haga falta hasta dejarlo al 100% hoy mismo, sin cuestionar el horario, para demostrar compromiso y evitar dar explicaciones sobre por qué no alcancé a terminarlo.',
        'C: Le agradezco la confianza, le explico amablemente que por compromisos personales debo retirarme a mi hora y le aseguro que mañana temprano retomaré la tarea como primera prioridad.',
        'D: Envío de inmediato lo que tengo avanzado hasta ese momento para cumplir con la entrega dentro de mi horario, dejando pendientes los últimos ajustes para revisarlos al día siguiente.',
      ],
      { 0: 2, 1: 1 },
      { 3: 2, 2: 1 }
    ),
    situationalQuestion(
      'es3',
      'A: Le escribo rápido al solicitante para pedir que me confirme cómo calcular esos datos antes de mandarlo, aunque eso me quite unos minutos y retrase el envío.\nB: Mando el reporte a tiempo usando el criterio habitual de otras entregas y aclaro en el mensaje que dos cifras están sujetas a confirmación.\nC: Ajusto las cifras faltantes con una estimación razonable según el historial para entregar el reporte completo antes de la reunión.\nD: Le indico que no puedo enviarlo hasta que me pasen los datos completos, porque mandar información a medias puede generar confusión.',
      'ES3 - Instrucción urgente con datos incompletos: Faltan 40 minutos para una reunión clave y te piden enviar de urgencia un reporte actualizado. Al revisarlo, notas que faltan un par de cifras recientes y que el criterio de cálculo no está del todo claro.',
      [
        'A: Le escribo rápido al solicitante para pedir que me confirme cómo calcular esos datos antes de mandarlo, aunque eso me quite unos minutos y retrase el envío.',
        'B: Mando el reporte a tiempo usando el criterio habitual de otras entregas y aclaro en el mensaje que dos cifras están sujetas a confirmación.',
        'C: Ajusto las cifras faltantes con una estimación razonable según el historial para entregar el reporte completo antes de la reunión.',
        'D: Le indico que no puedo enviarlo hasta que me pasen los datos completos, porque mandar información a medias puede generar confusión.',
      ],
      { 1: 2, 0: 1 },
      { 2: 2, 3: 1 }
    ),
    situationalQuestion(
      'es4',
      'A: Le pido revisar juntos qué tareas extra puedo ir transfiriendo o pausando para concentrarme en las funciones de mi puesto y mi sueldo actual.\nB: Lo entiendo, no digo nada más y sigo cubriendo esas tareas adicionales como hasta ahora para no generar incomodidad.\nC: Le comento que sin ese ajuste me enfocaré solo en las tareas de mi rol actual y dejo de hacer las adicionales desde hoy, sin revisar cómo quedan.\nD: Agradezco la respuesta y le pregunto qué criterios o metas concretas se toman en cuenta más adelante para evaluar un cambio salarial.',
      'ES4 - Iniciativa, carga extra y negativa de aumento: Desde hace meses asumiste por iniciativa tareas adicionales que no estaban en tu rol, y el área ya cuenta con ellas como parte del día a día. Pides un ajuste salarial por ese mayor aporte, pero tu líder te explica que por políticas y presupuesto actuales no es posible darte un aumento.',
      [
        'A: Le pido revisar juntos qué tareas extra puedo ir transfiriendo o pausando para concentrarme en las funciones de mi puesto y mi sueldo actual.',
        'B: Lo entiendo, no digo nada más y sigo cubriendo esas tareas adicionales como hasta ahora para no generar incomodidad.',
        'C: Le comento que sin ese ajuste me enfocaré solo en las tareas de mi rol actual y dejo de hacer las adicionales desde hoy, sin revisar cómo quedan.',
        'D: Agradezco la respuesta y le pregunto qué criterios o metas concretas se toman en cuenta más adelante para evaluar un cambio salarial.',
      ],
      { 0: 2, 3: 1 },
      { 2: 2, 1: 1 }
    ),
    situationalQuestion(
      'es5',
      'A: Le escribo a la persona que figura como mi jefatura directa para pedirle una breve alineación y confirmar a quién debo enviar mis avances y cómo ordenar las prioridades de ambos.\nB: Envío mis avances a ambas personas por separado cada vez que hago algo, para que las dos estén al tanto y no se sientan excluidas.\nC: Avanzo primero con lo que me pida quien parezca más apurado en el momento y espero a que me aclaren solos el tema del reporte más adelante.\nD: Les pregunto a los dos juntos en el mismo chat o reunión quién es el que manda al final para no perder el tiempo con pedidos cruzados.',
      'ES5 - Ambigüedad de reporte y dos referentes en el inicio: Llevas pocos días en el puesto y aún no te han dejado claro a quién debes reportar tus avances ni cuáles son tus funciones principales. En el día a día recibes indicaciones de dos personas distintas que parecen tener peso en el área y te piden cosas con urgencia.',
      [
        'A: Le escribo a la persona que figura como mi jefatura directa para pedirle una breve alineación y confirmar a quién debo enviar mis avances y cómo ordenar las prioridades de ambos.',
        'B: Envío mis avances a ambas personas por separado cada vez que hago algo, para que las dos estén al tanto y no se sientan excluidas.',
        'C: Avanzo primero con lo que me pida quien parezca más apurado en el momento y espero a que me aclaren solos el tema del reporte más adelante.',
        'D: Les pregunto a los dos juntos en el mismo chat o reunión quién es el que manda al final para no perder el tiempo con pedidos cruzados.',
      ],
      { 0: 2, 1: 1 },
      { 3: 2, 2: 1 }
    ),
  ],
};

export interface SituationalScoringReference {
  bestPoints: Record<number, number>;
  worstPoints: Record<number, number>;
}

export function getSituationalScoringReference(
  question: ExamQuestion
): SituationalScoringReference | undefined {
  const scenarioNumber = `${question.id} ${question.text}`.match(/\bES([1-5])\b/i)?.[1];
  const templateQuestion = scenarioNumber
    ? SITUATIONAL_JUDGMENT_EXAM.questions.find(
        (candidate) => candidate.id === `es${scenarioNumber}`
      )
    : undefined;

  if (templateQuestion?.bestPoints && templateQuestion.worstPoints) {
    return {
      bestPoints: hasPositivePoints(question.bestPoints)
        ? question.bestPoints!
        : templateQuestion.bestPoints,
      worstPoints: hasPositivePoints(question.worstPoints)
        ? question.worstPoints!
        : templateQuestion.worstPoints,
    };
  }

  if (question.bestPoints || question.worstPoints) {
    return {
      bestPoints: question.bestPoints || {},
      worstPoints: question.worstPoints || {},
    };
  }

  return undefined;
}

function hasPositivePoints(points?: Record<number, number>): points is Record<number, number> {
  return Boolean(points && Object.values(points).some((value) => value > 0));
}

export const PSYCHOMETRIC_EXAM_TEMPLATES: VacancyExam[] = [
  MINI_IPIP_EXAM,
  SITUATIONAL_JUDGMENT_EXAM,
];

export function getSituationalProfileLabel(score: number): string {
  const scoreBand = SITUATIONAL_SCORE_BANDS.find(
    (band) => score >= band.min && score <= band.max
  );
  return (
    scoreBand?.label ||
    (score > SITUATIONAL_SCORE_BANDS[0].max
      ? SITUATIONAL_SCORE_BANDS[0].label
      : SITUATIONAL_SCORE_BANDS[2].label)
  );
}

export function SJT_OPTION_LABEL(index: number): string {
  return SJT_OPTIONS[index] || '';
}

export function normalizeSituationalOption(option: string): string {
  return option.replace(/^[A-D]:\s*/i, '');
}
