import { Vacancy, JobApplication, User, RequiredDocument, VacancyTemplate } from '@/types/recruitment';
import { MINI_IPIP_EXAM, SITUATIONAL_JUDGMENT_EXAM, PSYCHOMETRIC_EXAM_TEMPLATES } from '@/features/recruitment/data/psychometricEvaluations';

export { PSYCHOMETRIC_EXAM_TEMPLATES };

export const COMPANY_NAME_ENV = (import.meta.env?.VITE_COMPANY_NAME ?? 'BATALLA GEOTECH').trim() || 'BATALLA GEOTECH';
export const ADMIN_EMAIL_ENV = (import.meta.env?.VITE_ADMIN_EMAIL ?? '').trim();

export const BRAND_ASSETS = {
  fullLogo: '/assets/img/logo-batalla-geotech.jpg_055a3479.jpeg',
  isotipo: '/assets/img/isotipo-batalla-geotech.jpg_d8f7970e.jpeg',
  aboutImage: '/assets/img/sobre-nosotros-batalla-geotech.jpg_b4dc866c.jpeg',
};

export const DEFAULT_ABOUT_COMPANY_IMAGE = BRAND_ASSETS.aboutImage;

export const DEFAULT_ABOUT_COMPANY = `En ${COMPANY_NAME_ENV} somos especialistas en ingeniería geotécnica, estabilización de taludes, perforación diamantina, cimentaciones profundas e infraestructura de alta complejidad. Nuestro equipo multidisciplinario combina rigor técnico en campo, equipamiento moderno y los más altos estándares de seguridad y calidad en cada proyecto.`;

export const DEFAULT_SELECTION_STAGES: string[] = [
  'Postulación en plataforma',
  'Revisión de CV y Récord de Notas',
  'Revisión de evaluación técnica y medición de habilidades (0–5)',
  'Entrevista con TI / Jefatura',
  'Validación final y selección',
];

export const DEFAULT_REQUIRED_DOCUMENTS: RequiredDocument[] = [
  {
    id: 'doc-default-cv',
    name: 'Currículum Vitae (CV) actualizado',
    isMandatory: true,
  },
  {
    id: 'doc-default-academic',
    name: 'Certificados / Récord académico',
    isMandatory: true,
  },
];

export const INITIAL_USERS: User[] = [
  {
    id: 'user-cand-01',
    email: 'candidato.demo@ejemplo.com',
    fullName: 'Carlos Alberto Mendoza',
    role: 'candidate',
    createdAt: '2026-08-01T10:00:00Z',
  },
  {
    id: 'user-emp-01',
    email: ADMIN_EMAIL_ENV || 'rrhh@ejemplo.com',
    fullName: `Equipo RR. HH. (${COMPANY_NAME_ENV})`,
    role: 'company',
    createdAt: '2026-07-15T08:00:00Z',
  },
];

export const INITIAL_VACANCIES: Vacancy[] = [
  {
    id: 'vac-001',
    title: 'Coordinador/a de Tecnología y Planificación de Red de Acceso',
    area: 'Gerencia de Ingeniería & Tecnología',
    location: 'Lima, Perú (Sede Central + Visita a Campo)',
    workType: 'Híbrido',
    contractType: 'Tiempo Completo',
    companyName: COMPANY_NAME_ENV,
    companyLogo: BRAND_ASSETS.isotipo,
    aboutCompany: DEFAULT_ABOUT_COMPANY,
    aboutCompanyImage: DEFAULT_ABOUT_COMPANY_IMAGE,
    description: `Buscamos un/a Coordinador/a de Tecnología y Planificación de Red de Acceso con alta capacidad analítica y liderazgo para supervisar la arquitectura, dimensionamiento y despliegue de proyectos de infraestructura y geotecnia. 

Serás responsable de coordinar con los equipos de ingeniería civil, contratistas y clientes corporativos para asegurar que los diseños técnicos cumplan con las especificaciones del proyecto y los niveles de servicio requeridos.`,
    requirements: [
      'Titulado/a y Colegiado/a en Ingeniería Civil, Telecomunicaciones, Geotecnia o Sistemas.',
      'Mínimo 3 años de experiencia en planificación y control técnico de proyectos de ingeniería.',
      'Dominio demostrado de herramientas GIS (MapInfo, ArcGIS, QGIS) para dimensionamiento espacial.',
      'Manejo avanzado de herramientas de análisis de datos (Python, SQL) para optimización.',
      'Manejo de MS Office a nivel profesional (Excel Avanzado para modelos presupuestales y dashboards).',
      'Inglés técnico intermedio-avanzado (lectura de especificaciones técnicas).',
    ],
    selectionProcess: [
      ...DEFAULT_SELECTION_STAGES.slice(0, 2),
      'Evaluación técnica práctica (Análisis de datos y diseño en MapInfo).',
      'Entrevista técnica con Liderazgo de Área y Recursos Humanos.',
      'Entrevista final de ajuste cultural y propuesta económica.',
    ],
    benefits: [
      'Sueldo competitivo acorde al mercado + Bonos por cumplimiento de proyectos.',
      'Ingreso a planilla desde el primer día con todos los beneficios de ley (CTS, Gratificaciones, Vacaciones).',
      'Seguro de Salud EPS cubierto al 80% para titular y derechohabientes.',
      'Horario híbrido flexible (3 días oficina / 2 días remoto).',
      'Capacitaciones continuas y certificaciones pagadas por la empresa.',
    ],
    requiredDocuments: [
      { id: 'doc-101', name: 'Currículum Vitae (CV) actualizado', isMandatory: true },
      { id: 'doc-102', name: 'Certificados / Récord académico', isMandatory: true },
    ],
    status: 'activa',
    createdAt: '2026-08-05T09:00:00Z',
    updatedAt: '2026-08-05T09:00:00Z',
    measurementRequirements: [
      {
        id: 'req-101',
        vacancyId: 'vac-001',
        skillName: 'Manejo de MS Office (Excel Avanzado)',
        category: 'herramienta',
        description: 'Manejo de tablas dinámicas, PowerQuery, macros básicas y modelos financieros.',
        minScoreExpected: 4,
        isMandatory: true,
      },
      {
        id: 'req-102',
        vacancyId: 'vac-001',
        skillName: 'MapInfo / Software GIS de Redes',
        category: 'herramienta',
        description: 'Diseño espacial de trazas de fibra óptica, cobertura de celdas y georreferenciación.',
        minScoreExpected: 4,
        isMandatory: true,
      },
      {
        id: 'req-103',
        vacancyId: 'vac-001',
        skillName: 'Programación en Python (Data Automation)',
        category: 'tecnica',
        description: 'Automatización de reportes, procesamiento de archivos log y análisis de datos.',
        minScoreExpected: 3,
        isMandatory: false,
      },
      {
        id: 'req-104',
        vacancyId: 'vac-001',
        skillName: 'Bases de Datos SQL',
        category: 'tecnica',
        description: 'Consultas complejas (JOINs, aggregations) para inventarios de red.',
        minScoreExpected: 3,
        isMandatory: true,
      },
      {
        id: 'req-105',
        vacancyId: 'vac-001',
        skillName: 'Redes de Telecomunicaciones & Acceso',
        category: 'tecnica',
        description: 'Conocimientos sólidos en tecnologías FTTH, PON, enlaces Microondas y MPLS.',
        minScoreExpected: 4,
        isMandatory: true,
      },
      {
        id: 'req-106',
        vacancyId: 'vac-001',
        skillName: 'Inglés Técnico',
        category: 'idioma',
        description: 'Comprensión de datasheets técnicos de marcas como Huawei, ZTE, Cisco.',
        minScoreExpected: 3,
        isMandatory: true,
      },
    ],
    examAccessMode: 'all_first_stage',
    exams: [
      MINI_IPIP_EXAM,
      SITUATIONAL_JUDGMENT_EXAM,
      {
        id: 'exam-101',
        title: 'Prueba 1: Conocimientos de Excel & SQL',
        description: 'Evaluación técnica rápida de selección única y múltiple con calificación automática.',
        isEnabled: true,
        questions: [
          {
            id: 'q-101',
            text: '¿Qué herramienta de Excel permite consolidar y transformar múltiples fuentes de datos antes de crear una tabla dinámica?',
            type: 'single_choice',
            options: ['Power Query', 'Formato Condicional', 'Validación de Datos', 'Buscar Objetivo'],
            correctOptionIndexes: [0],
            points: 10,
          },
          {
            id: 'q-102',
            text: 'Selecciona las cláusulas válidas en SQL para filtrar o agrupar registros:',
            type: 'multiple_choice',
            options: ['WHERE', 'GROUP BY', 'HAVING', 'MERGE INTO TABLE'],
            correctOptionIndexes: [0, 1, 2],
            points: 10,
          },
        ],
      },
      {
        id: 'exam-102',
        title: 'Prueba 2: Planificación de Red FTTH (Caso Práctico)',
        description: 'Pregunta abierta para evaluación del Líder TI / RR. HH.',
        isEnabled: true,
        questions: [
          {
            id: 'q-201',
            text: 'Describe brevemente cómo priorizarías el despliegue de nodos FTTH en una zona urbana con restricciones municipales.',
            type: 'open_text',
            points: 20,
          },
        ],
      },
    ],
  },
  {
    id: 'vac-002',
    title: 'Ingeniero/a de Control de Proyectos de Infraestructura',
    area: 'Gerencia de Operaciones & Obras Civil',
    location: 'Arequipa / Proyecto Antamina',
    workType: 'Presencial',
    contractType: 'Tiempo Completo',
    companyName: COMPANY_NAME_ENV,
    companyLogo: BRAND_ASSETS.isotipo,
    aboutCompany: DEFAULT_ABOUT_COMPANY,
    aboutCompanyImage: DEFAULT_ABOUT_COMPANY_IMAGE,
    description: `Buscamos un Ingeniero/a de Control de Proyectos encargado de realizar el seguimiento de cronogramas, control de costos (Earned Value Management) e informes de avance de obra en sitio.`,
    requirements: [
      'Ingeniero/a Civil o Industrial Titulado.',
      'Mínimo 4 años en gestión de obras civiles o proyectos mineros.',
      'Dominio avanzado de MS Project, Primavera P6 y Excel.',
    ],
    selectionProcess: [
      ...DEFAULT_SELECTION_STAGES.slice(0, 2),
      'Entrevista psicológica y técnica.',
      'Examen médico ocupacional para trabajo en altura.',
    ],
    benefits: [
      'Planilla completa.',
      'Alojamiento, viáticos y transporte de campamento 100% cubiertos.',
      'SCTR de salud y pensión.',
    ],
    requiredDocuments: [
      { id: 'doc-201', name: 'Currículum Vitae (CV) actualizado', isMandatory: true },
      { id: 'doc-202', name: 'Certificados / Récord académico', isMandatory: true },
    ],
    status: 'activa',
    createdAt: '2026-08-08T14:30:00Z',
    updatedAt: '2026-08-08T14:30:00Z',
    measurementRequirements: [
      {
        id: 'req-201',
        vacancyId: 'vac-002',
        skillName: 'MS Project / Primavera P6',
        category: 'herramienta',
        description: 'Planificación de ruta crítica y control presupuestario.',
        minScoreExpected: 4,
        isMandatory: true,
      },
      {
        id: 'req-202',
        vacancyId: 'vac-002',
        skillName: 'Autocad y Lectura de Planos',
        category: 'tecnica',
        description: 'Revisión técnica de interferencias en obras civiles.',
        minScoreExpected: 4,
        isMandatory: true,
      },
      {
        id: 'req-203',
        vacancyId: 'vac-002',
        skillName: 'Gestión de Valor Ganado (EVM)',
        category: 'tecnica',
        description: 'Métricas de costo y tiempo para proyectos de gran escala.',
        minScoreExpected: 3,
        isMandatory: false,
      },
    ],
    examAccessMode: 'all_first_stage',
    exams: [],
  },
];

export const INITIAL_VACANCY_TEMPLATES: VacancyTemplate[] = [
  {
    id: 'tpl-ti-estandar',
    name: 'Plantilla Estándar - Perfil Ingeniería / TI',
    title: 'Especialista / Coordinador Técnico',
    companyName: COMPANY_NAME_ENV,
    area: 'Gerencia de Ingeniería y Tecnología',
    location: 'Lima, Perú',
    workType: 'Híbrido',
    contractType: 'Tiempo Completo',
    description:
      'Buscamos un/a profesional para liderar el análisis, diseño y seguimiento de soluciones técnicas y proyectos operativos.',
    requirements: [
      'Profesional egresado o titulado en Ingeniería Civil, Geotecnia, Sistemas o afines.',
      'Experiencia mínima de 2 años en el puesto o funciones similares.',
      'Manejo de herramientas analíticas y reportes de gestión.',
    ],
    selectionProcess: [
      ...DEFAULT_SELECTION_STAGES.slice(0, 2),
      'Entrevista técnica con el área usuaria.',
      'Entrevista con RR. HH. y propuesta económica.',
    ],
    aboutCompany: DEFAULT_ABOUT_COMPANY,
    aboutCompanyImage: DEFAULT_ABOUT_COMPANY_IMAGE,
    benefits: [
      'Ingreso a planilla con todos los beneficios de ley.',
      'Seguro de Salud EPS.',
      'Modalidad híbrida y capacitaciones continuas.',
    ],
    requiredDocuments: [
      { id: 'tpl-doc-1', name: 'Currículum Vitae (CV) actualizado', isMandatory: true },
      { id: 'tpl-doc-2', name: 'Certificados / Récord académico', isMandatory: true },
    ],
    measurementRequirements: [
      {
        id: 'tpl-req-1',
        vacancyId: '',
        skillName: 'MS Office (Excel Avanzado)',
        category: 'herramienta',
        description: 'Tablas dinámicas, reportes y análisis de datos',
        minScoreExpected: 4,
        isMandatory: true,
      },
      {
        id: 'tpl-req-2',
        vacancyId: '',
        skillName: 'Bases de Datos SQL',
        category: 'tecnica',
        description: 'Consultas y extracción de información',
        minScoreExpected: 3,
        isMandatory: true,
      },
    ],
    createdAt: '2026-08-01T09:00:00Z',
  },
];

export const INITIAL_APPLICATIONS: JobApplication[] = [
  {
    id: 'app-001',
    vacancyId: 'vac-001',
    candidateId: 'user-cand-01',
    submittedAt: '2026-08-10T11:20:00Z',
    currentStageIndex: 1,
    status: 'En Revisión',
    matchScorePercentage: 91,
    notes: 'Excelente perfil técnico. Cuenta con experiencia en MapInfo y SQL.',
    candidateProfile: {
      id: 'prof-001',
      userId: 'user-cand-01',
      firstName: 'Carlos Alberto',
      lastName: 'Mendoza Ugarte',
      email: 'candidato.demo@ejemplo.com',
      phone: '+51 987 654 321',
      gender: 'Masculino',
      birthDate: '1995-04-18',
      cityResidence: 'Lima, Perú (Surco)',
      disabilityDeclaration: 'Sin discapacidad',
      isComplete: true,
      cvFileName: 'CV_CarlosMendoza_Ingeniero.pdf',
      cvFileUrl: '#',
      cvFileSize: '1.8 MB',
      academicRecordFileName: 'Record_Notas_UNI_2020.pdf',
      academicRecordUrl: '#',
      academicRecordSize: '2.4 MB',
      uploadedDocuments: [
        {
          documentId: 'doc-101',
          documentName: 'Currículum Vitae (CV) actualizado',
          fileName: 'CV_CarlosMendoza_Ingeniero.pdf',
          fileSize: '1.8 MB',
          fileUrl: '#',
          storageProvider: 'local',
          status: 'Aprobado',
        },
        {
          documentId: 'doc-102',
          documentName: 'Certificados / Récord académico',
          fileName: 'Record_Notas_UNI_2020.pdf',
          fileSize: '2.4 MB',
          fileUrl: '#',
          storageProvider: 'local',
          status: 'Pendiente de revisión',
        },
      ],
    },
    answers: [
      { requirementId: 'req-101', skillName: 'Manejo de MS Office (Excel Avanzado)', score: 5 },
      { requirementId: 'req-102', skillName: 'MapInfo / Software GIS de Redes', score: 4 },
      { requirementId: 'req-103', skillName: 'Programación en Python (Data Automation)', score: 3 },
      { requirementId: 'req-104', skillName: 'Bases de Datos SQL', score: 4 },
      { requirementId: 'req-105', skillName: 'Redes de Telecomunicaciones & Acceso', score: 5 },
      { requirementId: 'req-106', skillName: 'Inglés Técnico', score: 4 },
    ],
    examSubmissions: [
      {
        examId: 'exam-101',
        examTitle: 'Prueba 1: Conocimientos de Excel & SQL',
        answers: [
          { questionId: 'q-101', selectedOptionIndexes: [0], pointsAwarded: 10 },
          { questionId: 'q-102', selectedOptionIndexes: [0, 1], pointsAwarded: 6 },
        ],
        totalScore: 16,
        maxScore: 20,
        needsManualReview: false,
      },
      {
        examId: 'exam-102',
        examTitle: 'Prueba 2: Planificación de Red FTTH (Caso Práctico)',
        answers: [
          {
            questionId: 'q-201',
            textAnswer:
              'Primero levantaría las zonas de mayor densidad de clientes y factibilidad de ductos existentes en MapInfo, gestionando los permisos municipales por sectores críticos en paralelo.',
            pointsAwarded: 0,
          },
        ],
        totalScore: 0,
        maxScore: 20,
        needsManualReview: true,
      },
    ],
  },
  {
    id: 'app-002',
    vacancyId: 'vac-001',
    candidateId: 'user-cand-02',
    submittedAt: '2026-08-11T09:15:00Z',
    currentStageIndex: 2,
    status: 'Preseleccionado',
    matchScorePercentage: 82,
    notes: 'Cumple con los requisitos obligatorios. Agendar entrevista técnica.',
    candidateProfile: {
      id: 'prof-002',
      userId: 'user-cand-02',
      firstName: 'Sofía María',
      lastName: 'Paredes Rivas',
      email: 'sofia.paredes@correo.com',
      phone: '+51 912 345 678',
      gender: 'Femenino',
      birthDate: '1997-11-02',
      cityResidence: 'Lima, Perú (Miraflores)',
      disabilityDeclaration: 'Sin discapacidad',
      isComplete: true,
      cvFileName: 'CV_SofiaParedes_Telecom.pdf',
      cvFileUrl: '#',
      cvFileSize: '1.2 MB',
      academicRecordFileName: 'RecordAcademico_PUCP.pdf',
      academicRecordUrl: '#',
      academicRecordSize: '3.1 MB',
      uploadedDocuments: [
        {
          documentId: 'doc-101',
          documentName: 'Currículum Vitae (CV) actualizado',
          fileName: 'CV_SofiaParedes_Telecom.pdf',
          fileSize: '1.2 MB',
          fileUrl: '#',
          storageProvider: 'local',
          status: 'Aprobado',
        },
        {
          documentId: 'doc-102',
          documentName: 'Certificados / Récord académico',
          fileName: 'RecordAcademico_PUCP.pdf',
          fileSize: '3.1 MB',
          fileUrl: '#',
          storageProvider: 'local',
          status: 'Aprobado',
        },
      ],
    },
    answers: [
      { requirementId: 'req-101', skillName: 'Manejo de MS Office (Excel Avanzado)', score: 4 },
      { requirementId: 'req-102', skillName: 'MapInfo / Software GIS de Redes', score: 4 },
      { requirementId: 'req-103', skillName: 'Programación en Python (Data Automation)', score: 2 },
      { requirementId: 'req-104', skillName: 'Bases de Datos SQL', score: 3 },
      { requirementId: 'req-105', skillName: 'Redes de Telecomunicaciones & Acceso', score: 4 },
      { requirementId: 'req-106', skillName: 'Inglés Técnico', score: 5 },
    ],
    examSubmissions: [
      {
        examId: 'exam-101',
        examTitle: 'Prueba 1: Conocimientos de Excel & SQL',
        answers: [
          { questionId: 'q-101', selectedOptionIndexes: [0], pointsAwarded: 10 },
          { questionId: 'q-102', selectedOptionIndexes: [0, 1, 2], pointsAwarded: 10 },
        ],
        totalScore: 20,
        maxScore: 20,
        needsManualReview: false,
      },
    ],
  },
];
