import {
  User,
  UserRole,
  LoginCredentials,
  RegisterCandidateInput,
  AuthResponse,
  CandidateProfile,
  CandidateProfileInput,
} from '../src/types/recruitment';
import { apiRequest, setSessionToken } from './apiClient';
import { signInWithGoogle, firebaseLogOut } from '../lib/firebase';
import { isCandidateProfileComplete } from '../src/utils/profileValidation';

export { isCandidateProfileComplete };

export function getRoleLabel(role: UserRole): string {
  if (role === 'admin') return 'Administrador TI';
  if (role === 'company') return 'Empresa / RR. HH.';
  return 'Postulante';
}

export const authService = {
  /** GET /api/auth/config */
  async getAuthConfig(): Promise<{ companyConfigured: boolean }> {
    return apiRequest<{ companyConfigured: boolean }>('/api/auth/config');
  },

  /** GET /api/auth/me */
  async getCurrentSession(): Promise<{
    user: User | null;
    profile: CandidateProfile | null;
  }> {
    return apiRequest<{ user: User | null; profile: CandidateProfile | null }>(
      '/api/auth/me'
    );
  },

  /** POST /api/auth/login */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const res = await apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    if (res.token) setSessionToken(res.token);
    return res;
  },

  /** POST /api/auth/register — siempre crea cuentas con rol fijo "candidate" */
  async registerCandidate(input: RegisterCandidateInput): Promise<AuthResponse> {
    const res = await apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (res.token) setSessionToken(res.token);
    return res;
  },

  /** Google Sign-In via Firebase Auth + POST /api/auth/firebase */
  async loginWithGoogle(): Promise<AuthResponse> {
    const { idToken } = await signInWithGoogle();
    const res = await apiRequest<AuthResponse>('/api/auth/firebase', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    });
    if (res.token) setSessionToken(res.token);
    return res;
  },

  /** POST /api/auth/setup-admin — solo disponible si no existe ninguna cuenta Empresa/TI */
  async setupInitialAdmin(input: {
    email: string;
    password: string;
    fullName: string;
  }): Promise<AuthResponse> {
    const res = await apiRequest<AuthResponse>('/api/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (res.token) setSessionToken(res.token);
    return res;
  },

  /** POST /api/auth/logout */
  async logout(): Promise<void> {
    try {
      await apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear client state even if server is temporarily unreachable
    }
    setSessionToken(null);
    try {
      await firebaseLogOut();
    } catch {
      // Ignore Firebase sign-out errors
    }
  },

  /** POST /api/auth/forgot-password */
  async requestPasswordReset(email: string): Promise<{
    message: string;
    devResetToken?: string;
    devResetUrl?: string;
    expiresInMinutes?: number;
  }> {
    return apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  /** POST /api/auth/reset-password */
  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    return apiRequest('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  },

  /** GET /api/profile */
  async getCandidateProfile(): Promise<CandidateProfile | null> {
    const res = await apiRequest<{ profile: CandidateProfile | null }>('/api/profile');
    return res.profile;
  },

  /** PUT /api/profile */
  async saveCandidateProfile(input: CandidateProfileInput): Promise<CandidateProfile> {
    const res = await apiRequest<{ profile: CandidateProfile }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(input),
    });
    return res.profile;
  },
};
