export function normalizeRole(role: unknown): 'user' | 'admin' {
  return role === 'admin' ? 'admin' : 'user';
}

