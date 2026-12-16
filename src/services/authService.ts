import { apiRequest } from './api';
import { MemberProfile, UserRole } from '../types';

export interface AuthSession {
  token: string;
  role: UserRole;
  user: MemberProfile | { adminId: string; name: string; mobile: string; role: 'ADMIN' };
}

export const authService = {
  async memberLogin(mobile: string, pin: string): Promise<AuthSession> {
    const session = await apiRequest<AuthSession>('auth.memberLogin', { mobile, pin });
    sessionStorage.setItem('og_session_token', session.token);
    sessionStorage.setItem('og_user', JSON.stringify(session));
    return session;
  },

  async adminLogin(mobile: string, password: string): Promise<AuthSession> {
    const session = await apiRequest<AuthSession>('auth.adminLogin', { mobile, password });
    sessionStorage.setItem('og_session_token', session.token);
    sessionStorage.setItem('og_user', JSON.stringify(session));
    return session;
  },

  async logout(): Promise<void> {
    try {
      await apiRequest('auth.logout');
    } finally {
      sessionStorage.removeItem('og_session_token');
      sessionStorage.removeItem('og_user');
    }
  },

  getStoredSession(): AuthSession | null {
    const raw = sessionStorage.getItem('og_user');
    const token = sessionStorage.getItem('og_session_token');
    if (!raw || !token) return null;
    try {
      return JSON.parse(raw) as AuthSession;
    } catch {
      return null;
    }
  }
};
