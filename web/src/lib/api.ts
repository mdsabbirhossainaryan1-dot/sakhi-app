export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'https://api.sabbirsuraiya.xyz';
const TOKEN_KEY = 'shakhi_token';
const USER_KEY = 'shakhi_user';

export function saveToken(token: string) { localStorage.setItem(TOKEN_KEY, token); }
export function getToken() { if (typeof window === 'undefined') return ''; return localStorage.getItem(TOKEN_KEY) || ''; }
export function saveUser(user: unknown) { localStorage.setItem(USER_KEY, JSON.stringify(user)); }
export function getSavedUser<T>() { if (typeof window === 'undefined') return null; const raw = localStorage.getItem(USER_KEY); return raw ? (JSON.parse(raw) as T) : null; }
export function logout() { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); window.location.href = '/login'; }

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'API error');
  return data as T;
}

export async function uploadFile<T>(path: string, form: FormData): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Upload error');
  return data as T;
}

export async function privateBlobUrl(path: string) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new Error('Private file load failed');
  return URL.createObjectURL(await res.blob());
}

export async function downloadPrivatePath(path: string, fileName: string) {
  const url = await privateBlobUrl(path);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadPrivateFile(fileId: string, fileName: string) {
  return downloadPrivatePath(`/files/profile/${fileId}`, fileName);
}
