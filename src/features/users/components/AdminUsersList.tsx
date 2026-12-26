import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileX2,
  Briefcase,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AdminUserRecord,
  User,
  UserAccountStatus,
  UserRole,
} from '@/types/recruitment';
import { getRoleLabel } from '@/services/authService';
import { usersService } from '@/services/usersService';
import {
  PendingUserAction,
  UserActionConfirmModal,
} from '@/features/users/components/admin/UserActionConfirmModal';
import { PaginationBar } from '@/features/recruitment/components/admin/PaginationBar';

interface AdminUsersListProps {
  currentUser: User;
  showToast: (message: string) => void;
}

const formatDate = (iso: string): string => {
  try {
    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
};

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getRoleBadgeClasses = (role: UserRole): string => {
  if (role === 'admin') return 'bg-red-50 text-[#D60000] border-red-200';
  if (role === 'company') return 'bg-slate-900 text-white border-slate-900';
  return 'bg-slate-100 text-slate-700 border-slate-200';
};

export const AdminUsersList: React.FC<AdminUsersListProps> = ({
  currentUser,
  showToast,
}) => {
  const [usersList, setUsersList] = useState<AdminUserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | UserAccountStatus>('all');
  const [onlyWithoutApps, setOnlyWithoutApps] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [pendingAction, setPendingAction] = useState<PendingUserAction | null>(null);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newConfirmPassword, setNewConfirmPassword] = useState('');
  const [createUserError, setCreateUserError] = useState<string | null>(null);
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchInput, debouncedSearch, roleFilter, statusFilter, onlyWithoutApps]);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await usersService.listUsers({
        search: debouncedSearch,
        role: roleFilter,
        status: statusFilter,
      });
      setUsersList(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la lista de usuarios registrados.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    if (!onlyWithoutApps) return usersList;
    return usersList.filter((u) => u.role === 'candidate' && u.applicationsCount === 0);
  }, [usersList, onlyWithoutApps]);
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const paginatedUsers = useMemo(
    () => filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredUsers, currentPage, pageSize]
  );

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const stats = useMemo(() => {
    const total = usersList.length;
    const active = usersList.filter((u) => u.status === 'active').length;
    const staff = usersList.filter((u) => u.role === 'company' || u.role === 'admin').length;
    const candidatesNoApps = usersList.filter(
      (u) => u.role === 'candidate' && u.applicationsCount === 0
    ).length;
    return { total, active, staff, candidatesNoApps };
  }, [usersList]);

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    setIsSubmittingAction(true);
    try {
      let updated: AdminUserRecord;
      if (pendingAction.type === 'status') {
        updated = await usersService.updateUserStatus(
          pendingAction.user.id,
          pendingAction.nextStatus
        );
        showToast(
          updated.status === 'active'
            ? `Cuenta de ${updated.fullName} habilitada.`
            : `Cuenta de ${updated.fullName} deshabilitada.`
        );
      } else {
        updated = await usersService.updateUserRole(
          pendingAction.user.id,
          pendingAction.nextRole
        );
        const resolvedRole = updated.role || pendingAction.nextRole;
        updated = { ...pendingAction.user, ...updated, role: resolvedRole };
        showToast(
          `Rol de ${updated.fullName} actualizado a ${getRoleLabel(resolvedRole)}.`
        );
      }

      setUsersList((prev) => prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)));
      setPendingAction(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No se pudo aplicar el cambio solicitado.'
      );
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleRoleSelect = (user: AdminUserRecord, nextRole: UserRole) => {
    if (nextRole === user.role) return;
    setPendingAction({ type: 'role', user, nextRole });
  };

  const resetCreateForm = () => {
    setNewUsername('');
    setNewPassword('');
    setNewConfirmPassword('');
    setCreateUserError(null);
  };

  const handleCreateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const username = newUsername.trim();
    if (!username) {
      setCreateUserError('Ingresa el nombre de usuario o correo.');
      return;
    }
    if (newPassword.length < 6) {
      setCreateUserError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (newPassword !== newConfirmPassword) {
      setCreateUserError('Las contraseñas no coinciden.');
      return;
    }

    setIsCreatingUser(true);
    setCreateUserError(null);
    try {
      const created = await usersService.createUser({
        username,
        password: newPassword,
        confirmPassword: newConfirmPassword,
      });
      setUsersList((prev) => [created, ...prev]);
      showToast(`Usuario ${created.fullName || username} creado correctamente.`);
      resetCreateForm();
      setIsCreateModalOpen(false);
    } catch (err) {
      setCreateUserError(
        err instanceof Error ? err.message : 'No se pudo crear el usuario.'
      );
    } finally {
      setIsCreatingUser(false);
    }
  };

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setRoleFilter('all');
    setStatusFilter('all');
    setOnlyWithoutApps(false);
  };

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    roleFilter !== 'all' ||
    statusFilter !== 'all' ||
    onlyWithoutApps;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 text-[#D60000] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              Usuarios registrados
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
            Consulta cuentas de postulantes y equipo interno, identifica usuarios sin postulaciones y gestiona permisos o accesos de forma segura.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              resetCreateForm();
              setIsCreateModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D60000] hover:bg-red-700 text-white text-xs font-bold cursor-pointer shadow-xs"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Crear usuario</span>
          </button>

          <button
            type="button"
            onClick={() => void loadUsers()}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
            Total en vista
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{stats.total}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
            Cuentas activas
          </div>
          <div className="text-2xl font-extrabold text-emerald-700">{stats.active}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
            Empresa / Admin
          </div>
          <div className="text-2xl font-extrabold text-[#D60000]">{stats.staff}</div>
        </div>
        <button
          type="button"
          onClick={() => setOnlyWithoutApps((prev) => !prev)}
          className={`text-left rounded-2xl border p-4 sm:p-5 shadow-xs space-y-1 transition-colors cursor-pointer ${
            onlyWithoutApps
              ? 'bg-amber-50 border-amber-300'
              : 'bg-white border-slate-200 hover:border-amber-300'
          }`}
          title="Filtrar postulantes sin postulaciones"
        >
          <div className="text-[11px] font-bold text-amber-800 uppercase tracking-wide">
            Sin postulaciones
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-amber-700">
              {stats.candidatesNoApps}
            </span>
            <span className="text-[11px] font-bold text-amber-800 underline underline-offset-2">
              {onlyWithoutApps ? 'Activo' : 'Filtrar'}
            </span>
          </div>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por nombre o correo electrónico..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-[#D60000]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-[#D60000] cursor-pointer"
              aria-label="Filtrar por rol"
            >
              <option value="all">Todos los roles</option>
              <option value="candidate">Postulante</option>
              <option value="company">Empresa / RR. HH.</option>
              <option value="admin">Administrador TI</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | UserAccountStatus)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-[#D60000] cursor-pointer"
              aria-label="Filtrar por estado"
            >
              <option value="all">Todos los estados</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-center">
            <button
              type="button"
              onClick={() => setOnlyWithoutApps((prev) => !prev)}
              className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                onlyWithoutApps
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50'
              }`}
            >
              <FileX2 className="w-3.5 h-3.5 shrink-0" />
              <span>Sin postulaciones</span>
            </button>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
            <span>
              Mostrando <strong className="text-slate-900">{filteredUsers.length}</strong> usuario(s) con los filtros aplicados.
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="font-bold text-[#D60000] hover:underline cursor-pointer"
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </div>

      {/* Error State */}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#D60000] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm font-medium text-red-900">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="px-4 py-2 rounded-xl bg-white border border-red-200 text-xs font-bold text-[#D60000] hover:bg-red-100 cursor-pointer shrink-0"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-14 flex flex-col items-center justify-center gap-3 text-slate-500 shadow-xs">
          <Loader2 className="w-6 h-6 animate-spin text-[#D60000]" />
          <span className="text-xs font-semibold">Cargando usuarios registrados...</span>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs space-y-2">
          <Users className="w-8 h-8 text-slate-300 mx-auto" />
          <h2 className="text-sm font-extrabold text-slate-900">
            No se encontraron usuarios
          </h2>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {hasActiveFilters
              ? 'Prueba ajustando el texto de búsqueda o quitando alguno de los filtros.'
              : 'Todavía no hay usuarios registrados en el sistema.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f7f7f7] border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    <th className="py-3.5 px-5">Usuario</th>
                    <th className="py-3.5 px-4">Rol</th>
                    <th className="py-3.5 px-4">Estado</th>
                    <th className="py-3.5 px-4">Perfil / Postulaciones</th>
                    <th className="py-3.5 px-4">Registro</th>
                    <th className="py-3.5 px-5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {paginatedUsers.map((user) => {
                    const isSelf = user.id === currentUser.id;
                    const isCandidate = user.role === 'candidate';
                    return (
                      <tr
                        key={user.id}
                        className={`transition-colors hover:bg-slate-50/70 ${
                          user.status === 'inactive' ? 'opacity-75 bg-slate-50/50' : ''
                        }`}
                      >
                        <td className="py-4 px-5 max-w-[260px]">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-9 h-9 rounded-full bg-red-50 border border-red-200 text-[#D60000] text-[11px] font-extrabold flex items-center justify-center shrink-0">
                              {getInitials(user.fullName)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  title={user.fullName}
                                  tabIndex={0}
                                  className="text-sm font-bold text-slate-900 truncate focus:outline-none focus:underline"
                                >
                                  {user.fullName}
                                </span>
                                {isSelf && (
                                  <span className="px-1.5 py-0.5 rounded bg-red-50 text-[#D60000] border border-red-200 text-[10px] font-bold shrink-0">
                                    Tú
                                  </span>
                                )}
                              </div>
                              <div
                                title={user.email}
                                className="text-xs text-slate-500 truncate mt-0.5"
                              >
                                {user.email}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                Acceso: {user.authProvider === 'google' ? 'Google' : 'Correo y contraseña'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${getRoleBadgeClasses(
                              user.role
                            )}`}
                          >
                            {user.role === 'admin' || user.role === 'company' ? (
                              <ShieldCheck className="w-3 h-3 shrink-0" />
                            ) : (
                              <UserCheck className="w-3 h-3 shrink-0" />
                            )}
                            <span>{getRoleLabel(user.role)}</span>
                          </span>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                              user.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}
                          >
                            {user.status === 'active' ? (
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                            ) : (
                              <UserX className="w-3 h-3 shrink-0" />
                            )}
                            <span>{user.status === 'active' ? 'Activo' : 'Inactivo'}</span>
                          </span>
                        </td>

                        <td className="py-4 px-4">
                          {isCandidate ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold whitespace-nowrap ${
                                  user.hasCompleteProfile
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {user.hasCompleteProfile ? 'Perfil completo' : 'Perfil incompleto'}
                              </span>
                              {user.applicationsCount === 0 ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-300 bg-amber-50 text-amber-800 text-[10px] font-bold whitespace-nowrap">
                                  <FileX2 className="w-3 h-3 shrink-0" />
                                  Sin postulaciones
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 bg-white text-slate-700 text-[10px] font-bold whitespace-nowrap">
                                  <Briefcase className="w-3 h-3 shrink-0" />
                                  {user.applicationsCount}{' '}
                                  {user.applicationsCount === 1 ? 'postulación' : 'postulaciones'}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] font-medium text-slate-400">
                              Cuenta de gestión
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap text-slate-600 font-medium">
                          {formatDate(user.createdAt)}
                        </td>

                        <td className="py-4 px-5 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <select
                              value={user.role}
                              onChange={(e) =>
                                handleRoleSelect(user, e.target.value as UserRole)
                              }
                              aria-label={`Cambiar rol de ${user.fullName}`}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-200 cursor-pointer"
                            >
                              <option value="candidate" disabled={isSelf}>
                                Postulante
                              </option>
                              <option value="company">Empresa / RR. HH.</option>
                              <option value="admin">Administrador TI</option>
                            </select>

                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() =>
                                setPendingAction({
                                  type: 'status',
                                  user,
                                  nextStatus:
                                    user.status === 'active' ? 'inactive' : 'active',
                                })
                              }
                              title={
                                isSelf
                                  ? 'No puedes deshabilitar tu propia cuenta activa'
                                  : user.status === 'active'
                                    ? 'Deshabilitar acceso de esta cuenta'
                                    : 'Volver a habilitar acceso de esta cuenta'
                              }
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap ${
                                isSelf
                                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                  : user.status === 'active'
                                    ? 'bg-white text-red-700 border-red-200 hover:bg-red-50 cursor-pointer'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 cursor-pointer'
                              }`}
                            >
                              {user.status === 'active' ? 'Deshabilitar' : 'Habilitar'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-4">
            {paginatedUsers.map((user) => {
              const isSelf = user.id === currentUser.id;
              const isCandidate = user.role === 'candidate';
              return (
                <div
                  key={user.id}
                  className={`bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4 ${
                    user.status === 'inactive' ? 'opacity-80 bg-slate-50/60' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="w-10 h-10 rounded-full bg-red-50 border border-red-200 text-[#D60000] text-xs font-extrabold flex items-center justify-center shrink-0">
                        {getInitials(user.fullName)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <h3
                            title={user.fullName}
                            tabIndex={0}
                            className="text-sm font-extrabold text-slate-900 truncate focus:outline-none focus:underline"
                          >
                            {user.fullName}
                          </h3>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded bg-red-50 text-[#D60000] border border-red-200 text-[10px] font-bold shrink-0">
                              Tú
                            </span>
                          )}
                        </div>
                        <p
                          title={user.email}
                          className="text-xs text-slate-500 truncate mt-0.5"
                        >
                          {user.email}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold shrink-0 ${
                        user.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {user.status === 'active' ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-bold ${getRoleBadgeClasses(
                        user.role
                      )}`}
                    >
                      {getRoleLabel(user.role)}
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 font-medium">
                      {formatDate(user.createdAt)}
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-500 font-medium">
                      {user.authProvider === 'google' ? 'Google' : 'Local'}
                    </span>
                  </div>

                  {isCandidate ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                          user.hasCompleteProfile
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {user.hasCompleteProfile ? 'Perfil completo' : 'Perfil incompleto'}
                      </span>
                      {user.applicationsCount === 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-[11px] font-bold">
                          <FileX2 className="w-3.5 h-3.5 shrink-0" />
                          Sin postulaciones
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 text-[11px] font-bold">
                          <Briefcase className="w-3.5 h-3.5 shrink-0" />
                          {user.applicationsCount}{' '}
                          {user.applicationsCount === 1 ? 'postulación' : 'postulaciones'}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 font-medium">
                      Cuenta con acceso al panel de Empresa / RR. HH.
                    </p>
                  )}

                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleSelect(user, e.target.value as UserRole)}
                      aria-label={`Cambiar rol de ${user.fullName}`}
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-200"
                    >
                      <option value="candidate" disabled={isSelf}>
                        Rol: Postulante
                      </option>
                      <option value="company">Rol: Empresa / RR. HH.</option>
                      <option value="admin">Rol: Administrador TI</option>
                    </select>

                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() =>
                        setPendingAction({
                          type: 'status',
                          user,
                          nextStatus:
                            user.status === 'active' ? 'inactive' : 'active',
                        })
                      }
                      className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                        isSelf
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                          : user.status === 'active'
                            ? 'bg-white text-red-700 border-red-200 hover:bg-red-50 cursor-pointer'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 cursor-pointer'
                      }`}
                    >
                      {user.status === 'active' ? 'Deshabilitar' : 'Habilitar'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <PaginationBar
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredUsers.length}
            pageSizeOptions={[5, 10]}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </>
      )}

      {/* Confirmation Modal */}
      <UserActionConfirmModal
        action={pendingAction}
        isSubmitting={isSubmittingAction}
        onCancel={() => {
          if (!isSubmittingAction) setPendingAction(null);
        }}
        onConfirm={() => void handleConfirmAction()}
      />

      {/* Create User Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-[#D60000] flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </span>
                <h2 className="text-base font-extrabold text-slate-900">Crear usuario</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isCreatingUser) setIsCreateModalOpen(false);
                }}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUserSubmit} className="p-6 space-y-4">
              {createUserError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-900 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[#D60000] shrink-0" />
                  <span>{createUserError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Usuario
                </label>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="usuario@empresa.com o nombre de usuario"
                  disabled={isCreatingUser}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000]/20 focus:border-[#D60000]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Contraseña
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  disabled={isCreatingUser}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000]/20 focus:border-[#D60000]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Confirmar contraseña
                </label>
                <input
                  type="password"
                  value={newConfirmPassword}
                  onChange={(e) => setNewConfirmPassword(e.target.value)}
                  placeholder="Repite la contraseña"
                  disabled={isCreatingUser}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D60000]/20 focus:border-[#D60000]"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isCreatingUser}
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isCreatingUser}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D60000] hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {isCreatingUser && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isCreatingUser ? 'Creando...' : 'Crear usuario'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
