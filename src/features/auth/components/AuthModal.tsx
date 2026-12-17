import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@/types/recruitment';
import { BRAND_ASSETS, COMPANY_NAME_ENV } from '@/features/recruitment/data/initialData';
import { authService } from '@/services/authService';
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

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setInfoMessage(null);
    setIsSubmitting(true);
    try {
      const res = await authService.loginWithGoogle();
      resetFormFields();
      onLogin(res.user, { isNewCandidate: false });
      onClose();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar el inicio de sesión con Google.'
      );
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setInfoMessage(null);
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await authService.login({ email, password });
        resetFormFields();
        onLogin(res.user, { isNewCandidate: false });
        onClose();
      } else if (mode === 'register') {
        const res = await authService.registerCandidate({
          email,
          password,
          fullName: fullName.trim() || undefined,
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
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al procesar tu solicitud. Intenta nuevamente.'
      );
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
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md max-h-[92vh] overflow-y-auto relative">
        {/* Header */}
        <div className="bg-[#f7f7f7] text-slate-800 p-6 sm:p-7 relative border-b border-slate-200">
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-200/70 transition-colors cursor-pointer"
            aria-label="Cerrar ventana de acceso"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 mb-2">
            <img
              src={BRAND_ASSETS.isotipo}
              alt={COMPANY_NAME_ENV}
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded object-contain"
            />
            <span className="text-xs font-semibold text-slate-600">
              {COMPANY_NAME_ENV}
            </span>
          </div>

          <h2 className="text-xl font-extrabold text-slate-900">{headerTitle}</h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{headerSubtitle}</p>

          {showPrimaryTabs && (
            <div className="mt-5 grid grid-cols-2 gap-1.5 bg-slate-200/70 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Registrarse
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6 sm:p-7 space-y-5">
          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-red-900 text-xs font-semibold flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-[#D60000] shrink-0 mt-0.5" />
              <span className="leading-relaxed">{authError}</span>
            </div>
          )}

          {infoMessage && mode === 'login' && (
            <div
              role="status"
              className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs font-semibold flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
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
              {showPrimaryTabs && (
                <>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleGoogleSignIn}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                      />
                      <path
                        fill="#34A853"
                        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                      />
                    </svg>
                    <span>Continuar con Google</span>
                  </button>

                  <div className="relative flex items-center py-0.5">
                    <div className="grow border-t border-slate-200" />
                    <span className="shrink-0 mx-3 text-[11px] font-semibold text-slate-400">
                      o con tu correo
                    </span>
                    <div className="grow border-t border-slate-200" />
                  </div>
                </>
              )}

              <form
                key={`${mode}-${formResetKey}`}
                onSubmit={handleSubmit}
                autoComplete="off"
                className="space-y-4"
              >
                {(mode === 'register' || mode === 'setup-admin') && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {mode === 'setup-admin'
                        ? 'Nombre del responsable'
                        : 'Nombre básico (opcional)'}
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        required={mode === 'setup-admin'}
                        autoComplete="off"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={
                          mode === 'setup-admin'
                            ? 'Ej. Recursos Humanos'
                            : 'Ej. María López'
                        }
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Correo electrónico
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      autoComplete="off"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu-correo@ejemplo.com"
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Contraseña
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot-password')}
                        className="text-[11px] font-bold text-[#D60000] hover:underline cursor-pointer"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'setup-admin' ? 8 : mode === 'register' ? 6 : 1}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === 'setup-admin'
                          ? 'Mínimo 8 caracteres'
                          : mode === 'register'
                          ? 'Mínimo 6 caracteres'
                          : '••••••••'
                      }
                      className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 rounded-xl text-sm font-bold bg-[#D60000] hover:bg-red-700 disabled:opacity-60 text-white transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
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

              <div className="pt-4 border-t border-slate-100 space-y-3 text-center">
                {mode === 'login' ? (
                  <p className="text-xs text-slate-600">
                    ¿Aún no tienes cuenta de postulante?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-bold text-[#D60000] hover:underline cursor-pointer"
                    >
                      Regístrate aquí
                    </button>
                  </p>
                ) : (
                  <p className="text-xs text-slate-600">
                    ¿Ya tienes una cuenta?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-bold text-[#D60000] hover:underline cursor-pointer"
                    >
                      Inicia sesión
                    </button>
                  </p>
                )}

                {canSetupAdmin && mode !== 'setup-admin' && (
                  <button
                    type="button"
                    onClick={() => switchMode('setup-admin')}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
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
