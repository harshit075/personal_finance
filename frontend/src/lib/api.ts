export type ApiError = { message: string };

async function parseError(res: Response): Promise<ApiError> {
  try {
    const json = (await res.json()) as unknown;
    if (typeof json === 'object' && json && 'message' in json) {
      return { message: String((json as any).message) };
    }
  } catch {
    // ignore
  }
  return { message: `Request failed (${res.status})` };
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {})
    },
    ...init
  });

  if (!res.ok) throw await parseError(res);
  return (await res.json()) as T;
}

