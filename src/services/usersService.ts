import { AdminUserRecord, UserAccountStatus, UserRole } from '@/types/recruitment';
import { apiRequest } from '@/services/apiClient';

export interface UsersQueryFilters {
  search?: string;
  role?: 'all' | UserRole;
  status?: 'all' | UserAccountStatus;
}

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
    logs: Array<{
      id: string;
      action: string;
      actor?: string;
      target?: string;
      details?: string;
      createdAt: string;
    }>;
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
      logs: Array<{
        id: string;
        action: string;
        actor?: string;
        target?: string;
        details?: string;
        createdAt: string;
      }>;
      total?: number;
      pagination?: { total?: number };
    }>(`/api/logs${query ? `?${query}` : ''}`);
    const logs = res.logs || [];
    const total = res.total ?? res.pagination?.total;
    return {
      logs,
      total,
      isServerPaginated: typeof total === 'number',
    };
  },
};
