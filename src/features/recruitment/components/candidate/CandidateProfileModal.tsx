import React, { useState, useEffect } from 'react';
import {
  User,
  CandidateProfile,
  CandidateProfileInput,
} from '@/types/recruitment';
import { BRAND_ASSETS, COMPANY_NAME_ENV } from '@/features/recruitment/data/initialData';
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
import { X, UserCheck, AlertCircle, Save } from 'lucide-react';

interface CandidateProfileModalProps {
  isOpen: boolean;
  currentUser: User;
  profile: CandidateProfile | null;
  reason?: 'onboarding' | 'apply' | 'edit';
  onClose: () => void;
  onSaveProfile: (input: CandidateProfileInput) => void;
}

export const CandidateProfileModal: React.FC<CandidateProfileModalProps> = ({
  isOpen,
  currentUser,
  profile,
  reason = 'onboarding',
  onClose,
  onSaveProfile,
}) => {
  const [dni, setDni] = useState('');
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
  const [paternalLastName, setPaternalLastName] = useState('');
  const [maternalLastName, setMaternalLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<CandidateProfileInput['gender']>('Preferir no decir');
  const [birthDate, setBirthDate] = useState('');
  const [cityResidence, setCityResidence] = useState('');
  const [disabilityDeclaration, setDisabilityDeclaration] =
    useState<CandidateProfileInput['disabilityDeclaration']>('Sin discapacidad');
  const [disabilityDetails, setDisabilityDetails] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const split = splitCandidateNames(profile, currentUser.fullName);
      setDni(profile?.dni || currentUser.dni || '');
      setFirstName(split.firstName);
      setSecondName(split.secondName);
      setPaternalLastName(split.paternalLastName);
      setMaternalLastName(split.maternalLastName);
      setPhone(profile?.phone || '');
      setGender(profile?.gender || 'Preferir no decir');
      setBirthDate(profile?.birthDate || '');
      setCityResidence(profile?.cityResidence || '');
      setDisabilityDeclaration(profile?.disabilityDeclaration || 'Sin discapacidad');
      setDisabilityDetails(profile?.disabilityDetails || '');
      setErrorMsg(null);
    }
  }, [isOpen, currentUser, profile]);

  if (!isOpen) return null;

  const maxBirthDate = getMaxAdultBirthDate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isValidDni(dni)) {
      setErrorMsg('El DNI es obligatorio y debe contener exactamente 8 dígitos numéricos.');
      return;
    }

    if (
      !firstName.trim() ||
      !paternalLastName.trim() ||
      !maternalLastName.trim() ||
      !phone.trim() ||
      !birthDate.trim() ||
      !cityResidence.trim()
    ) {
      setErrorMsg('Por favor completa todos los campos obligatorios marcados con (*).');
      return;
    }

    const ageError = validateAdultBirthDate(birthDate);
    if (ageError) {
      setErrorMsg(ageError);
      return;
    }

    if (disabilityDeclaration === 'Con discapacidad declarada' && !disabilityDetails.trim()) {
      setErrorMsg('Indica los detalles o ajustes razonables que debamos considerar.');
      return;
    }

    const composed = composeCandidateNames({
      firstName,
      secondName,
      paternalLastName,
      maternalLastName,
    });

    try {
      onSaveProfile({
        dni: dni.trim(),
        firstName: composed.firstName,
        secondName: composed.secondName || undefined,
        paternalLastName: composed.paternalLastName,
        maternalLastName: composed.maternalLastName,
        lastName: composed.lastName,
        fullName: composed.fullName,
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
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No pudimos guardar tu perfil. Verifica los datos ingresados.'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/55 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="shrink-0 bg-[#f7f7f7] p-5 sm:p-6 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <img
              src={BRAND_ASSETS.isotipo}
              alt={COMPANY_NAME_ENV}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-xl object-contain bg-white border border-slate-200 p-1 shrink-0 mt-0.5"
            />
            <div className="space-y-1 min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                {reason === 'edit' ? 'Mi perfil de postulante' : 'Completa tu perfil de postulante'}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {reason === 'apply'
                  ? 'Para enviar tu postulación necesitas completar estos datos una sola vez. Se guardarán para futuras convocatorias.'
                  : reason === 'onboarding'
                  ? 'Completa tus datos personales ahora para agilizar tus postulaciones. Guardaremos esta información en tu cuenta.'
                  : 'Actualiza tus datos personales. Los cambios se reutilizarán en tus próximas postulaciones.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-200/70 transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar modal de perfil"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form
          id="candidate-profile-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-5"
        >
          {errorMsg && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-900 p-3.5 rounded-xl text-xs font-semibold flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-[#D60000] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                DNI <span className="text-[#D60000]">*</span>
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
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Ej. 71234567 (8 dígitos)"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Primer nombre <span className="text-[#D60000]">*</span>
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ej. María"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Segundo nombre <span className="text-slate-400 font-normal">(opcional)</span>
              </label>
              <input
                type="text"
                value={secondName}
                onChange={(e) => setSecondName(e.target.value)}
                placeholder="Ej. Alejandra"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Apellido paterno <span className="text-[#D60000]">*</span>
              </label>
              <input
                type="text"
                required
                value={paternalLastName}
                onChange={(e) => setPaternalLastName(e.target.value)}
                placeholder="Ej. López"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Apellido materno <span className="text-[#D60000]">*</span>
              </label>
              <input
                type="text"
                required
                value={maternalLastName}
                onChange={(e) => setMaternalLastName(e.target.value)}
                placeholder="Ej. Quispe"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Correo electrónico (de tu cuenta)
              </label>
              <input
                type="email"
                value={currentUser.email}
                readOnly
                disabled
                className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-600 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Teléfono / WhatsApp <span className="text-[#D60000]">*</span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+51 987 654 321"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Género <span className="text-[#D60000]">*</span>
              </label>
              <select
                value={gender}
                onChange={(e) =>
                  setGender(e.target.value as CandidateProfileInput['gender'])
                }
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
              >
                <option value="Masculino">Masculino</option>
                <option value="Femenino">Femenino</option>
                <option value="Otro">Otro</option>
                <option value="Preferir no decir">Preferir no decir</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Fecha de nacimiento <span className="text-[#D60000]">*</span>
              </label>
              <input
                type="date"
                required
                min={MIN_BIRTH_DATE}
                max={maxBirthDate}
                value={birthDate}
                onChange={(e) => {
                  setBirthDate(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Solo mayores de 18 años.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Ciudad y país de residencia <span className="text-[#D60000]">*</span>
              </label>
              <input
                type="text"
                required
                value={cityResidence}
                onChange={(e) => setCityResidence(e.target.value)}
                placeholder="Ej. Lima, Perú"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Declaración de discapacidad <span className="text-[#D60000]">*</span>
              </label>
              <select
                value={disabilityDeclaration}
                onChange={(e) =>
                  setDisabilityDeclaration(
                    e.target.value as CandidateProfileInput['disabilityDeclaration']
                  )
                }
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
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
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Detalles o ajustes razonables <span className="text-[#D60000]">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={disabilityDetails}
                  onChange={(e) => setDisabilityDetails(e.target.value)}
                  placeholder="Indica brevemente el tipo de apoyo o ajuste razonable requerido durante el proceso..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                />
              </div>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="shrink-0 px-5 sm:px-7 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              {reason === 'onboarding'
                ? 'También podrás completarlo más tarde desde Mi perfil.'
                : 'Se reutilizará en todas tus postulaciones.'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              {reason === 'onboarding' ? 'Más tarde' : 'Cancelar'}
            </button>
            <button
              type="submit"
              form="candidate-profile-form"
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#D60000] hover:bg-red-700 text-white shadow-sm flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4 shrink-0" />
              <span>
                {reason === 'apply'
                  ? 'Guardar y continuar postulación'
                  : 'Guardar perfil'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
