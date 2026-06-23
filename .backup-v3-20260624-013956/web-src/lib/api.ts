// === DOMAIN MARK ===
// This value comes from .env.local at build time.
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'https://api.sabbirsuraiya.xyz';

// Token key used in browser localStorage.
const TOKEN_KEY = 'shakhi_token';

// User key used in browser localStorage.
const USER_KEY = 'shakhi_user';

// Saves login token.
export function saveToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

// Reads login token.
export function getToken() {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(TOKEN_KEY) || '';
}

// Saves current user data.
export function saveUser(user: unknown) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

// Reads current user data.
export function getSavedUser<T>() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as T) : null;
}

// Clears login info.
export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.location.href = '/login';
}

// Main API helper for JSON requests.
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

// Upload helper for task/profile files.
export async function uploadFile<T>(path: string, form: FormData): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Upload error');
  return data as T;
}


// Downloads a private R2 file through the Rust Worker, then opens browser download.
export async function downloadPrivateFile(fileId: string, fileName: string) {
  const token = getToken();
  const res = await fetch(`${API_BASE}/files/profile/${fileId}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  if (!res.ok) throw new Error('Download failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}
