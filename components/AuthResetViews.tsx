import React, { useState } from 'react';
import {
  Mail,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  Copy,
  Check,
  ArrowLeft,
  HelpCircle,
} from 'lucide-react';

interface ForgotEmailTipProps {
  className?: string;
}

export const ForgotEmailTip: React.FC<ForgotEmailTipProps> = ({ className = '' }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-slate-50/80 text-left ${className}`}
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <HelpCircle className="w-3.5 h-3.5 text-[#D60000] shrink-0" />
          <span>¿Olvidaste con qué correo te registraste?</span>
        </span>
        <span className="text-[10px] text-slate-400 font-semibold">
          {expanded ? 'Ocultar' : 'Ver ayuda'}
        </span>
      </button>

      {expanded && (
        <div className="px-3.5 pb-3 pt-0.5 text-[11px] text-slate-600 leading-relaxed space-y-1.5 border-t border-slate-200/70">
          <p>
            • Revisa tu correo personal o institucional, así como el gestor de contraseñas de tu navegador.
          </p>
          <p>
            • Si creaste tu cuenta con Google, prueba el botón{' '}
            <strong className="text-slate-800">Continuar con Google</strong>.
          </p>
          <p>
            • Si aún no logras ubicar tu cuenta, contacta al área de{' '}
            <strong className="text-slate-800">RR. HH. / administrador de Batalla Geotech</strong>{' '}
            para verificar tu correo registrado.
          </p>
        </div>
      )}
    </div>
  );
};

interface ForgotPasswordFormProps {
  email: string;
  onEmailChange: (val: string) => void;
  isSubmitting: boolean;
  successMessage: string | null;
  devResetToken: string | null;
  formResetKey: number;
  onSubmit: (e: React.FormEvent) => void;
  onGoToReset: (prefillToken?: string) => void;
  onBackToLogin: () => void;
}

export const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({
  email,
  onEmailChange,
  isSubmitting,
  successMessage,
  devResetToken,
  formResetKey,
  onSubmit,
  onGoToReset,
  onBackToLogin,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!devResetToken) return;
    try {
      await navigator.clipboard.writeText(devResetToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="space-y-4">
      {successMessage && (
        <div
          role="status"
          className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs font-medium flex items-start gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span className="leading-relaxed">{successMessage}</span>
        </div>
      )}

      {devResetToken && (
        <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-950 text-[11px] space-y-2.5">
          <p className="font-bold text-amber-900">
            Código de recuperación (entorno de pruebas sin SMTP):
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-amber-200 text-[11px] font-mono text-slate-900 truncate">
              {devResetToken}
            </code>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-bold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => onGoToReset(devResetToken)}
            className="w-full py-2 rounded-lg bg-amber-900 hover:bg-amber-800 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Usar este código y definir nueva contraseña
          </button>
        </div>
      )}

      <form
        key={`forgot-${formResetKey}`}
        onSubmit={onSubmit}
        autoComplete="off"
        className="space-y-4"
      >
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Correo electrónico de tu cuenta
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="email"
              required
              autoComplete="off"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="tu-correo@ejemplo.com"
              className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 rounded-xl text-sm font-bold bg-[#D60000] hover:bg-red-700 disabled:opacity-60 text-white transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Enviar enlace o código de recuperación</span>
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
        <button
          type="button"
          onClick={onBackToLogin}
          className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver a iniciar sesión</span>
        </button>
        <button
          type="button"
          onClick={() => onGoToReset()}
          className="font-bold text-[#D60000] hover:underline cursor-pointer"
        >
          Ya tengo un código o enlace
        </button>
      </div>
    </div>
  );
};

interface ResetPasswordFormProps {
  token: string;
  onTokenChange: (val: string) => void;
  newPassword: string;
  onNewPasswordChange: (val: string) => void;
  confirmPassword: string;
  onConfirmPasswordChange: (val: string) => void;
  showPassword: boolean;
  onTogglePassword: () => void;
  isSubmitting: boolean;
  formResetKey: number;
  onSubmit: (e: React.FormEvent) => void;
  onBackToLogin: () => void;
  onRequestNewCode: () => void;
}

export const ResetPasswordForm: React.FC<ResetPasswordFormProps> = ({
  token,
  onTokenChange,
  newPassword,
  onNewPasswordChange,
  confirmPassword,
  onConfirmPasswordChange,
  showPassword,
  onTogglePassword,
  isSubmitting,
  formResetKey,
  onSubmit,
  onBackToLogin,
  onRequestNewCode,
}) => (
  <div className="space-y-4">
    <form
      key={`reset-${formResetKey}`}
      onSubmit={onSubmit}
      autoComplete="off"
      className="space-y-4"
    >
      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5">
          Código o enlace de recuperación
        </label>
        <div className="relative">
          <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            required
            autoComplete="off"
            value={token}
            onChange={(e) => onTokenChange(e.target.value)}
            placeholder="Pega el código o enlace recibido"
            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5">
          Nueva contraseña
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type={showPassword ? 'text' : 'password'}
            required
            minLength={6}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => onNewPasswordChange(e.target.value)}
            placeholder="Mínimo 6 caracteres"
            className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
          />
          <button
            type="button"
            onClick={onTogglePassword}
            className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5">
          Confirmar nueva contraseña
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type={showPassword ? 'text' : 'password'}
            required
            minLength={6}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => onConfirmPasswordChange(e.target.value)}
            placeholder="Repite la nueva contraseña"
            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000] focus:bg-white"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-3 rounded-xl text-sm font-bold bg-[#D60000] hover:bg-red-700 disabled:opacity-60 text-white transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer"
      >
        {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
        <span>Guardar nueva contraseña</span>
      </button>
    </form>

    <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
      <button
        type="button"
        onClick={onBackToLogin}
        className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Volver a iniciar sesión</span>
      </button>
      <button
        type="button"
        onClick={onRequestNewCode}
        className="font-bold text-[#D60000] hover:underline cursor-pointer"
      >
        Solicitar nuevo código
      </button>
    </div>
  </div>
);
