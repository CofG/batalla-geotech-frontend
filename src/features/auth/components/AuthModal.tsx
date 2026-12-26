import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@/types/recruitment';
import { BRAND_ASSETS, COMPANY_NAME_ENV } from '@/features/recruitment/data/initialData';
import { authService } from '@/services/authService';
import { ApiError } from '@/services/apiClient';
import { composeCandidateNames, isValidDni } from '@/utils/profileValidation';
import {
  ForgotEmailTip,
  ForgotPasswordForm,
  ResetPasswordForm,
} from '@/features/auth/components/AuthResetViews';
import {
  X,
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  IdCard,
} from 'lucide-react';

export type AuthModalMode =
  | 'login'
  | 'register'
  | 'setup-admin'
  | 'forgot-password'
  | 'reset-password';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register' | 'reset-password';
  initialResetToken?: string;
  onClose: () => void;
  onLogin: (user: User, context: { isNewCandidate: boolean }) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  initialResetToken = '',
  onClose,
  onLogin,
}) => {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [canSetupAdmin, setCanSetupAdmin] = useState(false);
  const [formResetKey, setFormResetKey] = useState(0);

  const [fullName, setFullName] = useState('');
  const [dni, setDni] = useState('');
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
  const [paternalLastName, setPaternalLastName] = useState('');
  const [maternalLastName, setMaternalLastName] = useState('');
  const [dniError, setDniError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [authError, setAuthError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [devResetToken, setDevResetToken] = useState<string | null>(null);

  const resetFormFields = useCallback(() => {
    setFullName('');
    setDni('');
    setFirstName('');
    setSecondName('');
    setPaternalLastName('');
    setMaternalLastName('');
    setDniError(null);
    setEmail('');
    setPassword('');
    setResetToken('');
    setNewPassword('');
    setConfirmPassword('');
    setAuthError(null);
    setInfoMessage(null);
    setDevResetToken(null);
    setShowPassword(false);
    setIsSubmitting(false);
    setFormResetKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    resetFormFields();
    if (!isOpen) return;

    setMode(initialMode);
    if (initialMode === 'reset-password' && initialResetToken) {
      setResetToken(initialResetToken);
    }

    authService
      .getAuthConfig()
      .then((cfg) => setCanSetupAdmin(!cfg.companyConfigured))
      .catch(() => setCanSetupAdmin(false));
  }, [isOpen, initialMode, initialResetToken, resetFormFields]);

  if (!isOpen) return null;

  const handleClose = () => {
    resetFormFields();
    onClose();
  };

  const switchMode = (next: AuthModalMode, prefillToken?: string) => {
    resetFormFields();
    setMode(next);
    if (next === 'reset-password' && prefillToken) {
      setResetToken(prefillToken);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setDniError(null);
    setInfoMessage(null);

    if (mode === 'register') {
      const cleanDni = dni.trim();
      if (!isValidDni(cleanDni)) {
        const msg = 'El DNI es obligatorio y debe contener exactamente 8 dígitos numéricos.';
        setDniError(msg);
        setAuthError(msg);
        return;
      }
      if (!firstName.trim() || !paternalLastName.trim() || !maternalLastName.trim()) {
        setAuthError('Completa tu primer nombre, apellido paterno y apellido materno.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await authService.login({ email, password });
        resetFormFields();
        onLogin(res.user, { isNewCandidate: false });
        onClose();
      } else if (mode === 'register') {
        const composed = composeCandidateNames({
          firstName,
          secondName,
          paternalLastName,
          maternalLastName,
        });
        const res = await authService.registerCandidate({
          email,
          password,
          dni: dni.trim(),
          firstName: composed.firstName,
          secondName: composed.secondName || undefined,
          paternalLastName: composed.paternalLastName,
          maternalLastName: composed.maternalLastName,
          lastName: composed.lastName,
          fullName: composed.fullName,
        });
        resetFormFields();
        onLogin(res.user, { isNewCandidate: true });
        onClose();
      } else if (mode === 'setup-admin') {
        const res = await authService.setupInitialAdmin({
          email,
          password,
          fullName,
        });
        resetFormFields();
        onLogin(res.user, { isNewCandidate: false });
        onClose();
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al procesar tu solicitud. Intenta nuevamente.';
      const isDniConflict =
        (err instanceof ApiError && err.status === 409) || /dni/i.test(message);
      if (mode === 'register' && isDniConflict) {
        const friendly =
          err instanceof ApiError && err.status === 409
            ? message || 'El DNI ingresado ya se encuentra registrado en el sistema.'
            : message;
        setDniError(friendly);
        setAuthError(friendly);
      } else {
        setAuthError(message);
      }
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setInfoMessage(null);
    setDevResetToken(null);
    setIsSubmitting(true);
    try {
      const res = await authService.requestPasswordReset(email);
      setInfoMessage(res.message);
      if (res.devResetToken) {
        setDevResetToken(res.devResetToken);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'No se pudo solicitar la recuperación de contraseña.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setInfoMessage(null);

    if (newPassword.length < 6) {
      setAuthError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setAuthError('Las contraseñas no coinciden. Verifica ambos campos.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await authService.resetPassword(resetToken, newPassword);
      resetFormFields();
      setMode('login');
      setInfoMessage(res.message);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'No se pudo restablecer la contraseña.'
      );
      setIsSubmitting(false);
    }
  };

  const headerTitle =
    mode === 'login'
      ? 'Iniciar sesión'
      : mode === 'register'
      ? 'Crear cuenta de postulante'
      : mode === 'forgot-password'
      ? 'Recuperar contraseña'
      : mode === 'reset-password'
      ? 'Definir nueva contraseña'
      : 'Configurar cuenta Empresa / TI';

  const headerSubtitle =
    mode === 'login'
      ? 'Ingresa con tu cuenta de postulante o de empresa. El sistema te dirigirá automáticamente a tu panel.'
      : mode === 'register'
      ? 'Regístrate en segundos. Podrás completar tu perfil de postulante antes de enviar tu primera postulación.'
      : mode === 'forgot-password'
      ? 'Ingresa tu correo y te enviaremos instrucciones para restablecer tu acceso de forma segura.'
      : mode === 'reset-password'
      ? 'Ingresa el código o enlace de recuperación recibido y define una nueva contraseña.'
      : 'Crea las credenciales iniciales de administración para gestionar convocatorias y postulantes.';

  const showPrimaryTabs = mode === 'login' || mode === 'register';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm">
      <div
        className={`bg-white rounded-2xl shadow-2xl border border-slate-200 w-full ${
          mode === 'register' ? 'max-w-2xl' : 'max-w-xl'
        } max-h-[92vh] overflow-y-auto relative`}
      >
        {/* Header */}
        <div className="bg-[#f7f7f7] text-slate-800 p-6 sm:p-8 relative border-b border-slate-200">
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 text-slate-600 hover:text-slate-900 p-2.5 rounded-full hover:bg-slate-200/80 transition-colors cursor-pointer"
            aria-label="Cerrar ventana de acceso"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="flex items-center gap-2.5 mb-2.5 pr-12">
            <img
              src={BRAND_ASSETS.isotipo}
              alt={COMPANY_NAME_ENV}
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded object-contain"
            />
            <span className="text-sm font-semibold text-slate-700">
              {COMPANY_NAME_ENV}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 pr-10">
            {headerTitle}
          </h2>
          <p className="text-base text-slate-700 mt-1.5 leading-relaxed">
            {headerSubtitle}
          </p>

          {showPrimaryTabs && (
            <div className="mt-6 grid grid-cols-2 gap-2 bg-slate-200/70 p-1.5 rounded-xl">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-3 px-4 rounded-xl text-base font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-3 px-4 rounded-xl text-base font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                Registrarse
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {authError && (
            <div
              role="alert"
              className="p-4 rounded-xl border border-red-200 bg-red-50 text-red-900 text-sm font-semibold flex items-start gap-2.5"
            >
              <AlertCircle className="w-5 h-5 text-[#D60000] shrink-0 mt-0.5" />
              <span className="leading-relaxed">{authError}</span>
            </div>
          )}

          {infoMessage && mode === 'login' && (
            <div
              role="status"
              className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-sm font-semibold flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{infoMessage}</span>
            </div>
          )}

          {mode === 'forgot-password' && (
            <>
              <ForgotPasswordForm
                email={email}
                onEmailChange={setEmail}
                isSubmitting={isSubmitting}
                successMessage={infoMessage}
                devResetToken={devResetToken}
                formResetKey={formResetKey}
                onSubmit={(e) => void handleForgotSubmit(e)}
                onGoToReset={(tok) => switchMode('reset-password', tok)}
                onBackToLogin={() => switchMode('login')}
              />
              <ForgotEmailTip />
            </>
          )}

          {mode === 'reset-password' && (
            <ResetPasswordForm
              token={resetToken}
              onTokenChange={setResetToken}
              newPassword={newPassword}
              onNewPasswordChange={setNewPassword}
              confirmPassword={confirmPassword}
              onConfirmPasswordChange={setConfirmPassword}
              showPassword={showPassword}
              onTogglePassword={() => setShowPassword((prev) => !prev)}
              isSubmitting={isSubmitting}
              formResetKey={formResetKey}
              onSubmit={(e) => void handleResetSubmit(e)}
              onBackToLogin={() => switchMode('login')}
              onRequestNewCode={() => switchMode('forgot-password')}
            />
          )}

          {(mode === 'login' || mode === 'register' || mode === 'setup-admin') && (
            <>
              <form
                key={`${mode}-${formResetKey}`}
                onSubmit={handleSubmit}
                autoComplete="off"
                className="space-y-5"
              >
                {mode === 'register' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div>
                      <label className="block text-base font-semibold text-slate-800 mb-1.5">
                        DNI <span className="text-[#D60000]">*</span>
                      </label>
                      <div className="relative">
                        <IdCard className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="\d{8}"
                          maxLength={8}
                          required
                          autoComplete="off"
                          value={dni}
                          onChange={(e) => {
                            const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 8);
                            setDni(digitsOnly);
                            if (dniError) setDniError(null);
                            if (authError) setAuthError(null);
                          }}
                          placeholder="8 dígitos numéricos"
                          aria-invalid={Boolean(dniError)}
                          className={`w-full min-h-[48px] pl-11 pr-4 py-3 bg-slate-50 border rounded-xl text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:bg-white ${
                            dniError
                              ? 'border-[#D60000] focus:ring-[#D60000]'
                              : 'border-slate-300 focus:ring-[#D60000]'
                          }`}
                        />
                      </div>
                      {dniError && (
                        <p className="mt-1.5 text-sm font-semibold text-[#D60000]">
                          {dniError}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-base font-semibold text-slate-800 mb-1.5">
                        Correo electrónico <span className="text-[#D60000]">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="email"
                          required
                          autoComplete="off"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="tu-correo@ejemplo.com"
                          className="w-full min-h-[48px] pl-11 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-base font-semibold text-slate-800 mb-1.5">
                        Primer nombre <span className="text-[#D60000]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Ej. María"
                        className="w-full min-h-[48px] px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-base font-semibold text-slate-800 mb-1.5">
                        Segundo nombre{' '}
                        <span className="text-sm font-medium text-slate-600">
                          (opcional)
                        </span>
                      </label>
                      <input
                        type="text"
                        autoComplete="off"
                        value={secondName}
                        onChange={(e) => setSecondName(e.target.value)}
                        placeholder="Ej. Alejandra"
                        className="w-full min-h-[48px] px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-base font-semibold text-slate-800 mb-1.5">
                        Apellido paterno <span className="text-[#D60000]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        value={paternalLastName}
                        onChange={(e) => setPaternalLastName(e.target.value)}
                        placeholder="Ej. López"
                        className="w-full min-h-[48px] px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-base font-semibold text-slate-800 mb-1.5">
                        Apellido materno <span className="text-[#D60000]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        value={maternalLastName}
                        onChange={(e) => setMaternalLastName(e.target.value)}
                        placeholder="Ej. Quispe"
                        className="w-full min-h-[48px] px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-base font-semibold text-slate-800 mb-1.5">
                        Contraseña <span className="text-[#D60000]">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Mínimo 6 caracteres"
                          className="w-full min-h-[48px] pl-11 pr-12 py-3 bg-slate-50 border border-slate-300 rounded-xl text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                          aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        >
                          {showPassword ? (
                            <EyeOff className="w-5 h-5" />
                          ) : (
                            <Eye className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {mode === 'setup-admin' && (
                      <div>
                        <label className="block text-base font-semibold text-slate-800 mb-1.5">
                          Nombre del responsable <span className="text-[#D60000]">*</span>
                        </label>
                        <div className="relative">
                          <UserIcon className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            required
                            autoComplete="off"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Ej. Recursos Humanos"
                            className="w-full min-h-[48px] pl-11 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-base font-semibold text-slate-800 mb-1.5">
                        Correo electrónico <span className="text-[#D60000]">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="email"
                          required
                          autoComplete="off"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="tu-correo@ejemplo.com"
                          className="w-full min-h-[48px] pl-11 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <label className="block text-base font-semibold text-slate-800">
                          Contraseña <span className="text-[#D60000]">*</span>
                        </label>
                        {mode === 'login' && (
                          <button
                            type="button"
                            onClick={() => switchMode('forgot-password')}
                            className="text-sm font-semibold text-[#D60000] hover:underline cursor-pointer"
                          >
                            ¿Olvidaste tu contraseña?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Lock className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={mode === 'setup-admin' ? 8 : 1}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={
                            mode === 'setup-admin' ? 'Mínimo 8 caracteres' : '••••••••'
                          }
                          className="w-full min-h-[48px] pl-11 pr-12 py-3 bg-slate-50 border border-slate-300 rounded-xl text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                          aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        >
                          {showPassword ? (
                            <EyeOff className="w-5 h-5" />
                          ) : (
                            <Eye className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-xl text-base sm:text-lg font-semibold bg-[#D60000] hover:bg-red-700 disabled:opacity-60 text-white transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-5 h-5 animate-spin" />}
                  <span>
                    {mode === 'login'
                      ? 'Ingresar'
                      : mode === 'register'
                      ? 'Crear cuenta y continuar'
                      : 'Crear cuenta de administrador'}
                  </span>
                </button>
              </form>

              {mode === 'login' && <ForgotEmailTip />}

              <div className="pt-4 border-t border-slate-200 space-y-3 text-center">
                {mode === 'login' ? (
                  <p className="text-base text-slate-700">
                    ¿Aún no tienes cuenta de postulante?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-semibold text-[#D60000] hover:underline cursor-pointer"
                    >
                      Regístrate aquí
                    </button>
                  </p>
                ) : (
                  <p className="text-base text-slate-700">
                    ¿Ya tienes una cuenta?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-semibold text-[#D60000] hover:underline cursor-pointer"
                    >
                      Inicia sesión
                    </button>
                  </p>
                )}

                {canSetupAdmin && mode !== 'setup-admin' && (
                  <button
                    type="button"
                    onClick={() => switchMode('setup-admin')}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Configurar acceso inicial de Empresa / TI</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
