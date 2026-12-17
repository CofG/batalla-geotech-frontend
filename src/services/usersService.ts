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
};
