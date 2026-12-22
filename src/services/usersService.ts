import { AdminUserRecord, UserAccountStatus, UserRole } from '@/types/recruitment';
import { apiRequest } from '@/services/apiClient';

export interface UsersQueryFilters {
  search?: string;
  role?: 'all' | UserRole;
  status?: 'all' | UserAccountStatus;
}

export interface SystemLogEntry {
  id: string;
  action: string;
  actor?: string;
  role?: string;
  entity?: string;
  target?: string;
  details?: string;
  statusCode?: number;
  method?: string;
  path?: string;
  ip?: string;
  createdAt: string;
  raw?: Record<string, unknown>;
}

const mapLogEntry = (item: Record<string, unknown>, index: number): SystemLogEntry => {
  const detailsVal = item.details;
  const detailsStr =
    typeof detailsVal === 'string'
      ? detailsVal
      : detailsVal && typeof detailsVal === 'object'
        ? JSON.stringify(detailsVal)
        : undefined;

  return {
    id: String(item.id ?? `log-${index}`),
    action: String(item.action ?? item.event ?? 'Evento del sistema'),
    actor: item.actor ? String(item.actor) : item.user ? String(item.user) : undefined,
    role: item.role ? String(item.role) : item.actorRole ? String(item.actorRole) : undefined,
    entity: item.entity ? String(item.entity) : undefined,
    target: item.target ? String(item.target) : undefined,
    details: detailsStr,
    statusCode:
      typeof item.statusCode === 'number'
        ? item.statusCode
        : typeof item.status === 'number'
          ? item.status
          : undefined,
    method: item.method ? String(item.method) : undefined,
    path: item.path ? String(item.path) : item.endpoint ? String(item.endpoint) : undefined,
    ip: item.ip ? String(item.ip) : undefined,
    createdAt: String(item.createdAt ?? item.timestamp ?? ''),
    raw: item,
  };
};

export const usersService = {
  /** GET /api/users (solo Empresa / TI) */
  async listUsers(filters: UsersQueryFilters = {}): Promise<AdminUserRecord[]> {
    const params = new URLSearchParams();
    if (filters.search?.trim()) params.set('search', filters.search.trim());
    if (filters.role && filters.role !== 'all') params.set('role', filters.role);
    if (filters.status && filters.status !== 'all') params.set('status', filters.status);

    const qs = params.toString();
    const res = await apiRequest<{ users: AdminUserRecord[] }>(
      `/api/users${qs ? `?${qs}` : ''}`
    );
    return res.users;
  },

  /** PATCH /api/users/:id/status */
  async updateUserStatus(
    userId: string,
    status: UserAccountStatus
  ): Promise<AdminUserRecord> {
    const res = await apiRequest<{ user: AdminUserRecord }>(
      `/api/users/${encodeURIComponent(userId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
    return res.user;
  },

  /** PATCH /api/users/:id/role */
  async updateUserRole(userId: string, role: UserRole): Promise<AdminUserRecord> {
    const res = await apiRequest<{ user: AdminUserRecord }>(
      `/api/users/${encodeURIComponent(userId)}/role`,
      {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      }
    );
    return res.user;
  },

  /** POST /api/users (crear usuario desde RR. HH. / Administrador) */
  async createUser(payload: {
    username: string;
    password: string;
    confirmPassword: string;
  }): Promise<AdminUserRecord> {
    const res = await apiRequest<{ user: AdminUserRecord }>('/api/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.user;
  },

  /** GET /api/logs (exclusivo rol Administrador TI) */
  async listLogs(params?: {
    page?: number;
    pageSize?: number;
  }): Promise<{
    logs: SystemLogEntry[];
    total?: number;
    isServerPaginated: boolean;
  }> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.pageSize) {
      qs.set('page_size', String(params.pageSize));
      qs.set('limit', String(params.pageSize));
      if (params.page) {
        qs.set('offset', String((params.page - 1) * params.pageSize));
      }
    }
    const query = qs.toString();
    const res = await apiRequest<{
      logs: Array<Record<string, unknown>>;
      total?: number;
      pagination?: { total?: number };
    }>(`/api/logs${query ? `?${query}` : ''}`);
    const logs = (res.logs || []).map((item, idx) => mapLogEntry(item, idx));
    const total = res.total ?? res.pagination?.total;
    return {
      logs,
      total,
      isServerPaginated: typeof total === 'number',
    };
  },
};
