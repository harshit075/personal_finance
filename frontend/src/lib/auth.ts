import { apiFetch } from './api';

export type AuthUser = { id: string; name: string; email: string; role: 'user' | 'admin' };

export async function getMe(): Promise<{ user: AuthUser | null }> {
  return apiFetch('/api/users/me', { method: 'GET' });
}

export async function login(email: string, password: string) {
  return apiFetch<{ user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
}

export async function signup(name: string, email: string, password: string) {
  return apiFetch<{ user: AuthUser; verificationRequired: boolean }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password })
  });
}

export async function logout() {
  return apiFetch<{ ok: true }>('/api/auth/logout', { method: 'POST' });
}

