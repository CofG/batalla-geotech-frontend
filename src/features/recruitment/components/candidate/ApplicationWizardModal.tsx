import React, { useState, useEffect, useRef } from 'react';
import {
  Vacancy,
  JobApplication,
  User,
  CandidateProfile,
  CandidateProfileInput,
  MeasurementAnswer,
  UploadedDocument,
} from '@/types/recruitment';
import { DEFAULT_REQUIRED_DOCUMENTS, BRAND_ASSETS } from '@/features/recruitment/data/initialData';
import { uploadDocumentToStorage } from '@/utils/documentStorage';
import {
  MIN_BIRTH_DATE,
  getMaxAdultBirthDate,
  validateAdultBirthDate,
} from '@/utils/ageValidation';
import {
  composeCandidateNames,
  isValidDni,
  splitCandidateNames,
} from '@/utils/profileValidation';
import {
  X,
  CheckCircle2,
  Upload,
  FileText,
  User as UserIcon,
  Award,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Check,
  Edit3,
  AlertCircle,
} from 'lucide-react';

interface ApplicationWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  vacancy: Vacancy;
  currentUser: User | null;
  savedProfile: CandidateProfile | null;
  onSaveCandidateProfile?: (input: CandidateProfileInput) => Promise<CandidateProfile>;
  onSubmitApplication: (application: JobApplication) => void;
}

export const ApplicationWizardModal: React.FC<ApplicationWizardModalProps> = ({
  isOpen,
  onClose,
  vacancy,
  currentUser,
  savedProfile,
  onSaveCandidateProfile,
  onSubmitApplication,
}) => {
  // Wizard steps: 'A' (Personal Data), 'B' (Documents), 'C' (Technical Filters)
  const [currentStep, setCurrentStep] = useState<'A' | 'B' | 'C'>('A');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const isRegisteredUserWithProfile = Boolean(currentUser && savedProfile?.isComplete);

  // Step A: Personal Data State
  const [dni, setDni] = useState('');
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
  const [paternalLastName, setPaternalLastName] = useState('');
  const [maternalLastName, setMaternalLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'Masculino' | 'Femenino' | 'Otro' | 'Preferir no decir'>('Preferir no decir');
  const [birthDate, setBirthDate] = useState('');
  const [cityResidence, setCityResidence] = useState('');
  const [disabilityDeclaration, setDisabilityDeclaration] = useState<
    'Sin discapacidad' | 'Con discapacidad declarada' | 'Prefiero no responder'
  >('Sin discapacidad');
  const [disabilityDetails, setDisabilityDetails] = useState('');

  // Step B: Dynamic Documents State (keyed by requiredDocument.id)
  const [uploadedDocsById, setUploadedDocsById] = useState<Record<string, UploadedDocument>>({});
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);

  // Step C: Technical Filter Scores State (map requirement id -> score 0-5, empty until selected)
  const [skillRatings, setSkillRatings] = useState<Record<string, number>>({});
  const [showMissingRatings, setShowMissingRatings] = useState(false);
  const uploadingDocIdsRef = useRef(new Set<string>());
  const submissionInProgressRef = useRef(false);
  const flowSessionRef = useRef(0);

  const requiredDocumentsList =
    vacancy.requiredDocuments && vacancy.requiredDocuments.length > 0
      ? vacancy.requiredDocuments
      : DEFAULT_REQUIRED_DOCUMENTS;

  const lastInitKeyRef = useRef<string | null>(null);

  // Initialize data only when modal opens or vacancy changes (not when profile saves mid-flow)
  useEffect(() => {
    if (!isOpen) {
      lastInitKeyRef.current = null;
      submissionInProgressRef.current = false;
      flowSessionRef.current += 1;
      return;
    }

    const initKey = `${vacancy.id}:${currentUser?.id || 'anon'}`;
    if (lastInitKeyRef.current === initKey) {
      return;
    }
    lastInitKeyRef.current = initKey;

    setErrorBanner(null);
    setUploadedDocsById({});
    setUploadingDocId(null);
    submissionInProgressRef.current = false;
    flowSessionRef.current += 1;

    if (currentUser) {
      const split = splitCandidateNames(savedProfile, currentUser.fullName);
      setDni(savedProfile?.dni || currentUser.dni || '');
      setFirstName(split.firstName);
      setSecondName(split.secondName);
      setPaternalLastName(split.paternalLastName);
      setMaternalLastName(split.maternalLastName);
      setEmail(currentUser.email);
      setPhone(savedProfile?.phone || '');
      setGender(savedProfile?.gender || 'Preferir no decir');
      setBirthDate(savedProfile?.birthDate || '');
      setCityResidence(savedProfile?.cityResidence || '');
      setDisabilityDeclaration(savedProfile?.disabilityDeclaration || 'Sin discapacidad');
      setDisabilityDetails(savedProfile?.disabilityDetails || '');
      setCurrentStep(savedProfile?.isComplete ? 'B' : 'A');
    } else {
      setDni('');
      setFirstName('');
      setSecondName('');
      setPaternalLastName('');
      setMaternalLastName('');
      setEmail('');
      setPhone('');
      setGender('Preferir no decir');
      setBirthDate('');
      setCityResidence('');
      setDisabilityDeclaration('Sin discapacidad');
      setDisabilityDetails('');
      setCurrentStep('A');
    }

    // Never preselect any rating on Step C; candidate must choose explicitly
    setSkillRatings({});
    setShowMissingRatings(false);
  }, [isOpen, currentUser, savedProfile, vacancy.id]);

  if (!isOpen) return null;

  const handleRatingChange = (reqId: string, score: number) => {
    setSkillRatings((prev) => ({
      ...prev,
      [reqId]: score,
    }));
  };

  const handleFileUpload = async (docId: string, docName: string, file: File) => {
    if (uploadingDocIdsRef.current.has(docId)) return;
    uploadingDocIdsRef.current.add(docId);
    const flowSession = flowSessionRef.current;
    setUploadingDocId(docId);
    setErrorBanner(null);
    try {
      const result = await uploadDocumentToStorage(file);
      if (flowSession === flowSessionRef.current) {
        setUploadedDocsById((prev) => ({
          ...prev,
          [docId]: {
            documentId: docId,
            documentName: docName,
            fileName: result.fileName,
            fileSize: result.fileSize,
            fileUrl: result.fileUrl,
            storageProvider: result.storageProvider,
            status: 'Pendiente de revisión',
          },
        }));
      }
    } catch (err) {
      if (flowSession === flowSessionRef.current) {
        setErrorBanner(
          err instanceof Error ? err.message : 'No se pudo procesar el archivo seleccionado.'
        );
      }
    } finally {
      uploadingDocIdsRef.current.delete(docId);
      if (flowSession === flowSessionRef.current) {
        setUploadingDocId(null);
      }
    }
  };

  const maxBirthDate = getMaxAdultBirthDate();

  const composedNames = composeCandidateNames({
    firstName,
    secondName,
    paternalLastName,
    maternalLastName,
  });

  const validatePersonalProfile = () => {
    if (!isValidDni(dni)) {
      setErrorBanner('El DNI es obligatorio y debe contener exactamente 8 dígitos numéricos.');
      return false;
    }
    if (
      !firstName.trim() ||
      !paternalLastName.trim() ||
      !maternalLastName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !birthDate.trim() ||
      !cityResidence.trim()
    ) {
      setErrorBanner('Por favor completa todos los campos obligatorios de tu perfil personal (*).');
      return false;
    }
    const ageError = validateAdultBirthDate(birthDate);
    if (ageError) {
      setErrorBanner(ageError);
      return false;
    }
    if (disabilityDeclaration === 'Con discapacidad declarada' && !disabilityDetails.trim()) {
      setErrorBanner('Por favor especifica los detalles o ajustes razonables para tu declaración.');
      return false;
    }
    return true;
  };

  const buildProfileInput = (): CandidateProfileInput => ({
    dni: dni.trim(),
    firstName: composedNames.firstName,
    secondName: composedNames.secondName || undefined,
    paternalLastName: composedNames.paternalLastName,
    maternalLastName: composedNames.maternalLastName,
    lastName: composedNames.lastName,
    fullName: composedNames.fullName,
    phone: phone.trim(),
    gender,
    birthDate: birthDate.trim(),
    cityResidence: cityResidence.trim(),
    disabilityDeclaration,
    disabilityDetails:
      disabilityDeclaration === 'Con discapacidad declarada'
        ? disabilityDetails.trim()
        : undefined,
  });

  const hasProfileChanges = () => {
    if (!savedProfile) return true;
    const savedSplit = splitCandidateNames(savedProfile);
    return (
      dni.trim() !== (savedProfile.dni || '').trim() ||
      firstName.trim() !== savedSplit.firstName ||
      secondName.trim() !== savedSplit.secondName ||
      paternalLastName.trim() !== savedSplit.paternalLastName ||
      maternalLastName.trim() !== savedSplit.maternalLastName ||
      phone.trim() !== (savedProfile.phone || '').trim() ||
      gender !== savedProfile.gender ||
      birthDate.trim() !== (savedProfile.birthDate || '').trim() ||
      cityResidence.trim() !== (savedProfile.cityResidence || '').trim() ||
      disabilityDeclaration !== savedProfile.disabilityDeclaration ||
      (disabilityDeclaration === 'Con discapacidad declarada'
        ? disabilityDetails.trim()
        : '') !== (savedProfile.disabilityDetails || '').trim()
    );
  };

  const persistProfileIfNeeded = async (): Promise<boolean> => {
    if (!currentUser || !onSaveCandidateProfile || !hasProfileChanges()) {
      return true;
    }
    setIsSavingProfile(true);
    try {
      await onSaveCandidateProfile(buildProfileInput());
      return true;
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'No pudimos guardar los cambios de tu perfil. Verifica tus datos.'
      );
      return false;
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleStepANext = async () => {
    if (!validatePersonalProfile()) return;
    setErrorBanner(null);
    const ok = await persistProfileIfNeeded();
    if (!ok) return;
    setCurrentStep('B');
  };

  const validateMandatoryDocuments = () => {
    const missingMandatory = requiredDocumentsList.filter(
      (doc) => doc.isMandatory && !uploadedDocsById[doc.id]
    );
    if (missingMandatory.length > 0) {
      setErrorBanner(
        `Debes adjuntar los documentos obligatorios antes de continuar: ${missingMandatory
          .map((d) => d.name)
          .join(', ')}.`
      );
      return false;
    }
    setErrorBanner(null);
    return true;
  };

  const handleStepBNext = () => {
    if (!validateMandatoryDocuments()) return;
    setCurrentStep('C');
  };

  const missingMandatoryRatings = vacancy.measurementRequirements.filter(
    (req) => req.isMandatory && typeof skillRatings[req.id] !== 'number'
  );

  const handleFinalSubmit = async () => {
    if (submissionInProgressRef.current) return;
    submissionInProgressRef.current = true;

    if (!validatePersonalProfile()) {
      setCurrentStep('A');
      submissionInProgressRef.current = false;
      return;
    }
    const profileSaved = await persistProfileIfNeeded();
    if (!profileSaved) {
      setCurrentStep('A');
      submissionInProgressRef.current = false;
      return;
    }
    if (!validateMandatoryDocuments()) {
      setCurrentStep('B');
      submissionInProgressRef.current = false;
      return;
    }
    if (missingMandatoryRatings.length > 0) {
      setShowMissingRatings(true);
      setErrorBanner(
        `Debes seleccionar una puntuación (0 a 5) en todos los criterios obligatorios antes de enviar: ${missingMandatoryRatings
          .map((r) => r.skillName)
          .join(', ')}.`
      );
      setCurrentStep('C');
      submissionInProgressRef.current = false;
      return;
    }

    let totalScoreObtained = 0;
    let maxPossibleScore = 0;

    const measurementAnswersList: MeasurementAnswer[] = vacancy.measurementRequirements
      .filter((req) => typeof skillRatings[req.id] === 'number')
      .map((req) => {
        const candidateScore = skillRatings[req.id];
        totalScoreObtained += candidateScore;
        maxPossibleScore += 5;
        return {
          requirementId: req.id,
          skillName: req.skillName,
          score: candidateScore,
        };
      });

    const matchPercentage =
      maxPossibleScore > 0 ? Math.round((totalScoreObtained / maxPossibleScore) * 100) : 100;

    const uploadedList = requiredDocumentsList
      .map((doc) => uploadedDocsById[doc.id])
      .filter((d): d is UploadedDocument => Boolean(d));

    const firstDoc = uploadedList[0];
    const secondDoc = uploadedList[1];

    const newApplication: JobApplication = {
      id: 'app-' + Date.now(),
      vacancyId: vacancy.id,
      candidateId: currentUser?.id || '',
      currentStageIndex: 0, // Etapa 1 completada al postular
      candidateProfile: {
        id: savedProfile?.id || 'prof-' + (currentUser?.id || Date.now()),
        userId: currentUser?.id || '',
        dni: dni.trim(),
        firstName: composedNames.firstName,
        secondName: composedNames.secondName || undefined,
        paternalLastName: composedNames.paternalLastName,
        maternalLastName: composedNames.maternalLastName,
        lastName: composedNames.lastName,
        fullName: composedNames.fullName,
        email: currentUser?.email || email.trim(),
        phone: phone.trim(),
        gender,
        birthDate: birthDate.trim(),
        cityResidence: cityResidence.trim(),
        disabilityDeclaration,
        disabilityDetails:
          disabilityDeclaration === 'Con discapacidad declarada'
            ? disabilityDetails.trim()
            : undefined,
        isComplete: true,
        cvFileName: firstDoc?.fileName,
        cvFileSize: firstDoc?.fileSize,
        cvFileUrl: firstDoc?.fileUrl,
        academicRecordFileName: secondDoc?.fileName,
        academicRecordSize: secondDoc?.fileSize,
        academicRecordUrl: secondDoc?.fileUrl,
        uploadedDocuments: uploadedList,
      },
      submittedAt: new Date().toISOString(),
      answers: measurementAnswersList,
      status: 'Postulado',
      matchScorePercentage: matchPercentage,
    };

    onSubmitApplication(newApplication);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-5xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Fixed Header */}
        <div className="shrink-0 bg-white text-slate-900 p-5 sm:p-7 relative border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            title="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="pr-10 flex items-start gap-3">
            <img
              src={BRAND_ASSETS.isotipo}
              alt={vacancy.companyName}
              className="w-10 h-10 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1 shrink-0 mt-0.5"
            />
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded text-[10px] uppercase font-extrabold tracking-wider bg-[#D60000] text-white shadow-xs">
                  Portal de Postulación
                </span>
                <span className="text-xs text-slate-500 font-semibold">{vacancy.companyName}</span>
              </div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
                {vacancy.title}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Área: <strong className="text-slate-800">{vacancy.area}</strong> | Ubicación:{' '}
                <strong className="text-slate-800">{vacancy.location}</strong>
              </p>
            </div>
          </div>

          {/* Step Stepper Header Indicator */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shrink-0 self-start md:self-center">
            <button
              type="button"
              onClick={() => {
                setErrorBanner(null);
                setCurrentStep('A');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                currentStep === 'A'
                  ? 'bg-[#D60000] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full font-extrabold text-[10px] flex items-center justify-center ${
                  currentStep === 'A' ? 'bg-white/20 text-white' : 'bg-white text-slate-700 border border-slate-200'
                }`}
              >
                A
              </span>
              <span className="hidden sm:inline">Datos Personales</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorBanner(null);
                setCurrentStep('B');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                currentStep === 'B'
                  ? 'bg-[#D60000] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full font-extrabold text-[10px] flex items-center justify-center ${
                  currentStep === 'B' ? 'bg-white/20 text-white' : 'bg-white text-slate-700 border border-slate-200'
                }`}
              >
                B
              </span>
              <span className="hidden sm:inline">Documentos</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (validateMandatoryDocuments()) {
                  setCurrentStep('C');
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                currentStep === 'C'
                  ? 'bg-[#D60000] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full font-extrabold text-[10px] flex items-center justify-center ${
                  currentStep === 'C' ? 'bg-white/20 text-white' : 'bg-white text-slate-700 border border-slate-200'
                }`}
              >
                C
              </span>
              <span className="hidden sm:inline">Filtros (0-5)</span>
            </button>
          </div>
        </div>

        {/* Scrollable Workspace Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 bg-slate-50/70 space-y-6">
          {errorBanner && (
            <div className="bg-red-50 border border-red-200 text-red-900 p-4 rounded-2xl text-xs font-semibold flex items-center justify-between gap-3 max-w-4xl mx-auto">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{errorBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ================= PASO A: DATOS PERSONALES OBLIGATORIOS ================= */}
          {currentStep === 'A' && (
            <div className="space-y-6 animate-fade-in max-w-4xl mx-auto w-full">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
                <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
                  <span className="p-2.5 rounded-xl bg-red-100 text-red-600 font-bold">
                    <UserIcon className="w-5 h-5" />
                  </span>
                  <div className="space-y-0.5">
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Paso A: Registro de Datos Personales
                    </h2>
                    <p className="text-xs text-slate-500">
                      Completa tu información personal y de contacto. Todos los campos con (*) son obligatorios.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      DNI <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="\d{8}"
                      maxLength={8}
                      required
                      value={dni}
                      onChange={(e) => {
                        setDni(e.target.value.replace(/\D/g, '').slice(0, 8));
                        if (errorBanner) setErrorBanner(null);
                      }}
                      placeholder="Ej. 71234567 (8 dígitos)"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Primer nombre <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Ej. Carlos"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Segundo nombre <span className="text-slate-400 font-normal normal-case">(opcional)</span>
                    </label>
                    <input
                      type="text"
                      value={secondName}
                      onChange={(e) => setSecondName(e.target.value)}
                      placeholder="Ej. Alberto"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Apellido paterno <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={paternalLastName}
                      onChange={(e) => setPaternalLastName(e.target.value)}
                      placeholder="Ej. Mendoza"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Apellido materno <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={maternalLastName}
                      onChange={(e) => setMaternalLastName(e.target.value)}
                      placeholder="Ej. Ramírez"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Correo Electrónico <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="candidato@ejemplo.com"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Teléfono / WhatsApp <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+51 987 654 321"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Género
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
                    >
                      <option value="Masculino">Masculino</option>
                      <option value="Femenino">Femenino</option>
                      <option value="Otro">Otro</option>
                      <option value="Preferir no decir">Preferir no decir</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Fecha de Nacimiento <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      min={MIN_BIRTH_DATE}
                      max={maxBirthDate}
                      value={birthDate}
                      onChange={(e) => {
                        setBirthDate(e.target.value);
                        if (errorBanner) setErrorBanner(null);
                      }}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Solo mayores de 18 años.
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Ciudad y País de Residencia
                    </label>
                    <input
                      type="text"
                      value={cityResidence}
                      onChange={(e) => setCityResidence(e.target.value)}
                      placeholder="Ej. Lima, Perú"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Declaración de Capacidades / Discapacidad
                    </label>
                    <select
                      value={disabilityDeclaration}
                      onChange={(e) => setDisabilityDeclaration(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-red-500 focus:bg-white"
                    >
                      <option value="Sin discapacidad">Sin discapacidad declarada</option>
                      <option value="Con discapacidad declarada">
                        Con discapacidad declarada (Carnet CONADIS)
                      </option>
                      <option value="Prefiero no responder">Prefiero no responder</option>
                    </select>
                  </div>

                  {disabilityDeclaration === 'Con discapacidad declarada' && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Detalles o ajustes razonables <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={disabilityDetails}
                        onChange={(e) => setDisabilityDetails(e.target.value)}
                        placeholder="Indica brevemente el tipo de apoyo o ajuste razonable requerido..."
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 font-medium focus:ring-2 focus:ring-red-500 focus:bg-white"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= PASO B: CARGA DINÁMICA DE DOCUMENTOS ================= */}
          {currentStep === 'B' && (
            <div className="space-y-6 animate-fade-in max-w-4xl mx-auto w-full">
              {isRegisteredUserWithProfile && (
                <div className="bg-white text-slate-800 p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs">
                    <Sparkles className="w-4 h-4 text-[#D60000] shrink-0" />
                    <span>
                      Datos personales precargados para{' '}
                      <strong className="text-slate-900">
                        {composedNames.fullName}
                      </strong>{' '}
                      ({email}).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCurrentStep('A')}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-50 hover:bg-red-100 text-[#D60000] border border-red-200 flex items-center gap-1.5 cursor-pointer self-start sm:self-center"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar Datos Personales</span>
                  </button>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
                <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
                  <span className="p-2.5 rounded-xl bg-red-100 text-red-600 font-bold">
                    <Upload className="w-5 h-5" />
                  </span>
                  <div className="space-y-0.5">
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Paso B: Carga de Documentación Requerida
                    </h2>
                    <p className="text-xs text-slate-500">
                      Adjunta los documentos configurados para esta convocatoria en formato PDF, Word o imagen.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {requiredDocumentsList.map((doc) => {
                    const uploaded = uploadedDocsById[doc.id];
                    const isUploading = uploadingDocId === doc.id;

                    return (
                      <div
                        key={doc.id}
                        className={`border-2 border-dashed rounded-2xl p-5 sm:p-6 text-center space-y-4 transition-colors ${
                          uploaded
                            ? 'border-emerald-300 bg-emerald-50/40'
                            : doc.isMandatory
                            ? 'border-red-200 bg-red-50/30'
                            : 'border-slate-300 bg-slate-50'
                        }`}
                      >
                        <div
                          className={`w-11 h-11 rounded-full flex items-center justify-center mx-auto shadow-md ${
                            uploaded
                              ? 'bg-emerald-600 text-white'
                              : doc.isMandatory
                              ? 'bg-red-600 text-white'
                              : 'bg-slate-800 text-white'
                          }`}
                        >
                          <FileText className="w-5 h-5" />
                        </div>

                        <div>
                          <div className="flex items-center justify-center gap-1.5 flex-wrap">
                            <h3 className="text-sm font-extrabold text-slate-900">{doc.name}</h3>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                doc.isMandatory
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {doc.isMandatory ? 'Obligatorio *' : 'Opcional'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Formato PDF, DOC, DOCX (Máx. 10MB)
                          </p>
                        </div>

                        {uploaded && (
                          <div className="bg-white p-3 rounded-xl border border-emerald-200 flex items-center justify-between gap-2 text-xs font-bold text-slate-800">
                            <div className="text-left min-w-0">
                              <div className="truncate">{uploaded.fileName}</div>
                              <div className="text-[10px] text-slate-400 font-medium">
                                {uploaded.fileSize}
                              </div>
                            </div>
                            <span className="text-emerald-600 flex items-center gap-1 text-[10px] shrink-0">
                              <Check className="w-4 h-4" /> Cargado
                            </span>
                          </div>
                        )}

                        <label
                          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs shadow-xs transition-colors ${
                            isUploading
                              ? 'bg-slate-400 text-white cursor-wait'
                              : uploaded
                              ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 cursor-pointer'
                              : 'bg-slate-800 hover:bg-slate-700 text-white cursor-pointer'
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {isUploading
                              ? 'Procesando archivo...'
                              : uploaded
                              ? 'Reemplazar archivo'
                              : 'Seleccionar archivo'}
                          </span>
                          <input
                            type="file"
                            disabled={isUploading}
                            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleFileUpload(doc.id, doc.name, file);
                              }
                              e.currentTarget.value = '';
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================= PASO C: FILTROS DE EVALUACIÓN TÉCNICA (0-5) ================= */}
          {currentStep === 'C' && (
            <div className="space-y-6 animate-fade-in max-w-5xl mx-auto w-full">
              {isRegisteredUserWithProfile && (
                <div className="bg-white text-slate-800 p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="p-2 rounded-xl bg-[#D60000] text-white font-bold shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-sm font-extrabold text-slate-900">
                          Resumen del Postulante
                        </strong>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          Listo para enviar
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        <strong className="text-slate-800">Candidato:</strong> {composedNames.fullName} ({email}) |{' '}
                        <strong className="text-slate-800">Documentos adjuntos:</strong> {Object.keys(uploadedDocsById).length}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCurrentStep('A')}
                    className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-[#D60000] border border-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Revisar Mi Perfil</span>
                  </button>
                </div>
              )}

              <div className="bg-red-50 border border-red-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
                <Award className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs text-red-950 space-y-1">
                  <strong className="block text-red-900">
                    Paso C: Autoevaluación Técnica de Requisitos (Escala 0 a 5)
                  </strong>
                  <p>
                    Por favor evalúa tu nivel de conocimiento para cada tecnología requerida por la empresa en esta vacante.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {vacancy.measurementRequirements.map((req, idx) => {
                  const hasAnswer = typeof skillRatings[req.id] === 'number';
                  const currentRating = hasAnswer ? skillRatings[req.id] : null;
                  const isMissing = showMissingRatings && req.isMandatory && !hasAnswer;

                  return (
                    <div
                      key={req.id}
                      className={`bg-white border rounded-2xl p-5 sm:p-6 shadow-sm space-y-4 transition-all ${
                        isMissing
                          ? 'border-[#D60000] ring-2 ring-red-100'
                          : 'border-slate-200 hover:border-red-300'
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
                            {req.category}
                          </span>
                          {req.isMandatory && (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 text-[#D60000] border border-red-200">
                              Obligatorio *
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-900">
                          {idx + 1}. {req.skillName}
                        </h3>
                        {req.description && (
                          <p className="text-xs text-slate-500 mt-0.5">{req.description}</p>
                        )}
                      </div>

                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-700">Tu Autoevaluación:</span>
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-black border ${
                              currentRating !== null
                                ? 'bg-slate-100 text-slate-900 border-slate-200'
                                : isMissing
                                ? 'bg-red-50 text-[#D60000] border-red-200'
                                : 'bg-slate-50 text-slate-400 border-slate-200'
                            }`}
                          >
                            {currentRating !== null ? `${currentRating} / 5` : 'Sin responder'}
                          </span>
                        </div>

                        <div className="grid grid-cols-6 gap-1.5">
                          {[0, 1, 2, 3, 4, 5].map((score) => {
                            const isSelected = currentRating === score;
                            return (
                              <button
                                key={score}
                                type="button"
                                onClick={() => {
                                  handleRatingChange(req.id, score);
                                  if (errorBanner) setErrorBanner(null);
                                }}
                                className={`py-2 rounded-xl font-black text-xs transition-all cursor-pointer border ${
                                  isSelected
                                    ? 'bg-red-600 text-white border-red-700 shadow-md scale-105'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {score}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex justify-between text-[10px] text-slate-400 font-semibold px-0.5">
                          <span>0 = Sin dominio</span>
                          <span>3 = Intermedio</span>
                          <span>5 = Experto</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Fixed Footer (Never cut off) */}
        <div className="shrink-0 px-5 sm:px-8 py-4 sm:py-5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          {currentStep === 'A' && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSavingProfile}
                onClick={() => {
                  void handleStepANext();
                }}
                className="px-7 py-3 rounded-xl font-extrabold text-xs sm:text-sm bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white shadow-lg flex items-center gap-2 cursor-pointer transition-all"
              >
                <span>
                  {isSavingProfile
                    ? 'Guardando perfil...'
                    : 'Siguiente: Cargar Documentos (Paso B)'}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {currentStep === 'B' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setErrorBanner(null);
                  setCurrentStep('A');
                }}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Volver a Datos Personales (Paso A)</span>
              </button>
              <button
                type="button"
                onClick={handleStepBNext}
                className="px-7 py-3 rounded-xl font-extrabold text-xs sm:text-sm bg-red-600 hover:bg-red-500 text-white shadow-lg flex items-center gap-2 cursor-pointer transition-all"
              >
                <span>Siguiente: Responder Filtros (Paso C)</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {currentStep === 'C' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setErrorBanner(null);
                  setCurrentStep('B');
                }}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Volver a Documentos (Paso B)</span>
              </button>
              <button
                type="button"
                disabled={isSavingProfile}
                onClick={() => {
                  void handleFinalSubmit();
                }}
                className="px-8 py-3 rounded-xl font-black text-xs sm:text-sm bg-gradient-to-r from-red-600 via-rose-600 to-red-500 hover:from-red-500 hover:to-rose-500 disabled:opacity-60 text-white shadow-xl flex items-center gap-2 cursor-pointer transition-all"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>Confirmar & Enviar Postulación</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
