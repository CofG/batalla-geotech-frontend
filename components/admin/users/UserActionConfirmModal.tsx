import React from 'react';
import { AlertTriangle, Loader2, ShieldAlert, UserX, X } from 'lucide-react';
import { AdminUserRecord, UserAccountStatus, UserRole } from '../../../src/types/recruitment';
import { getRoleLabel } from '../../../services/authService';

export type PendingUserAction =
  | { type: 'role'; user: AdminUserRecord; nextRole: UserRole }
  | { type: 'status'; user: AdminUserRecord; nextStatus: UserAccountStatus };

interface UserActionConfirmModalProps {
  action: PendingUserAction | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const UserActionConfirmModal: React.FC<UserActionConfirmModalProps> = ({
  action,
  isSubmitting,
  onCancel,
  onConfirm,
}) => {
  if (!action) return null;

  const isRoleChange = action.type === 'role';
  const isPromotingToStaff =
    isRoleChange && (action.nextRole === 'admin' || action.nextRole === 'company');
  const isDisabling = action.type === 'status' && action.nextStatus === 'inactive';

  const title = isRoleChange
    ? isPromotingToStaff
      ? `Otorgar rol de ${getRoleLabel(action.nextRole)}`
      : 'Cambiar rol a Postulante'
    : isDisabling
      ? 'Deshabilitar cuenta de usuario'
      : 'Habilitar cuenta de usuario';

  const confirmLabel = isRoleChange
    ? isPromotingToStaff
      ? `Sí, asignar ${getRoleLabel(action.nextRole)}`
      : 'Confirmar cambio de rol'
    : isDisabling
      ? 'Sí, deshabilitar cuenta'
      : 'Sí, habilitar cuenta';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-action-modal-title"
    >
      <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4 bg-[#f7f7f7]">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isPromotingToStaff || isDisabling
                  ? 'bg-red-50 text-[#D60000] border border-red-200'
                  : 'bg-slate-100 text-slate-700 border border-slate-200'
              }`}
            >
              {isPromotingToStaff ? (
                <ShieldAlert className="w-5 h-5" />
              ) : isDisabling ? (
                <UserX className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3
                id="user-action-modal-title"
                className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug"
              >
                {title}
              </h3>
              <p className="text-xs text-slate-500 truncate">{action.user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white cursor-pointer disabled:opacity-50"
            aria-label="Cerrar confirmación"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1 text-xs">
            <div className="font-bold text-slate-900">{action.user.fullName}</div>
            <div className="text-slate-600 break-all">{action.user.email}</div>
            <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
              <span>
                Rol actual: <strong className="text-slate-800">{getRoleLabel(action.user.role)}</strong>
              </span>
              {isRoleChange && (
                <>
                  <span>→</span>
                  <span>
                    Nuevo rol:{' '}
                    <strong className="text-[#D60000]">{getRoleLabel(action.nextRole)}</strong>
                  </span>
                </>
              )}
            </div>
          </div>

          {isPromotingToStaff && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-[#D60000] shrink-0 mt-0.5" />
              <div className="text-xs text-red-900 leading-relaxed space-y-1">
                <p className="font-bold">
                  Advertencia de permisos elevados
                </p>
                <p>
                  Al asignar el rol de <strong>{getRoleLabel(action.nextRole)}</strong>, este usuario tendrá acceso completo al panel de gestión: podrá crear y editar vacantes, revisar expedientes de postulantes, descargar documentos personales, gestionar usuarios y modificar la configuración del sistema.
                </p>
              </div>
            </div>
          )}

          {isRoleChange && !isPromotingToStaff && (
            <p className="text-xs text-slate-600 leading-relaxed">
              Esta cuenta perderá el acceso al panel de Empresa / RR. HH. y únicamente podrá usar el portal de postulaciones. Su sesión actual se cerrará para aplicar el cambio.
            </p>
          )}

          {isDisabling && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-900 leading-relaxed">
                El usuario no podrá iniciar sesión y cualquier sesión activa se cerrará de inmediato. Sus datos y postulaciones previas se conservarán y podrás volver a habilitar la cuenta en cualquier momento.
              </p>
            </div>
          )}

          {!isRoleChange && !isDisabling && (
            <p className="text-xs text-slate-600 leading-relaxed">
              El usuario volverá a tener acceso al sistema con su rol actual ({getRoleLabel(action.user.role)}).
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#f7f7f7] border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold text-white shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
              isPromotingToStaff || isDisabling
                ? 'bg-[#D60000] hover:bg-red-700'
                : 'bg-slate-900 hover:bg-slate-800'
            }`}
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
