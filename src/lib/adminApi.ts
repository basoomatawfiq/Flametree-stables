import {
  AdminUserRecord,
  AuditLogRecord,
  BookingRecord,
  BookingStatus,
  DevTeamStatus,
  InquiryRecord,
  SiteSettings,
  ThemeConfig,
} from '../types';

export interface AdminBootstrapPayload {
  settings: SiteSettings;
  bookings: BookingRecord[];
  inquiries: InquiryRecord[];
  horses: Record<string, unknown>[];
  activities: Record<string, unknown>[];
  lessons: Record<string, unknown>[];
  events: Record<string, unknown>[];
  gallery: Record<string, unknown>[];
  testimonials: Record<string, unknown>[];
  articles: Record<string, unknown>[];
  auditLogs: AuditLogRecord[];
  devTeam: DevTeamStatus;
}

async function apiFetch<T>(url: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function fetchAdminInitStatus(): Promise<{ initialized: boolean }> {
  return apiFetch<{ initialized: boolean }>('/api/admin/status');
}

export async function claimSystemAdmin(payload: {
  email: string;
  displayName: string;
  password: string;
}): Promise<{ token: string; user: AdminUserRecord }> {
  return apiFetch('/api/admin/claim', { method: 'POST', body: JSON.stringify(payload) });
}

export async function loginAdmin(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; user: AdminUserRecord }> {
  return apiFetch('/api/admin/login', { method: 'POST', body: JSON.stringify(payload) });
}

export async function logoutAdmin(token: string): Promise<void> {
  await apiFetch('/api/admin/logout', { method: 'POST' }, token).catch(() => undefined);
}

export async function fetchAdminMe(token: string): Promise<{ user: AdminUserRecord; devTeam: DevTeamStatus }> {
  return apiFetch('/api/admin/me', {}, token);
}

export async function updateOwnCredentials(
  token: string,
  payload: {
    currentPassword: string;
    newEmail?: string;
    newDisplayName?: string;
    newPassword?: string;
  }
): Promise<{ token: string; user: AdminUserRecord }> {
  return apiFetch('/api/admin/credentials', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export async function fetchAdminUsers(token: string): Promise<{ users: AdminUserRecord[] }> {
  return apiFetch('/api/admin/users', {}, token);
}

export async function createAdminUser(
  token: string,
  payload: { email: string; displayName?: string; password: string; role: 'admin' | 'editor' }
): Promise<{ user: AdminUserRecord }> {
  return apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export async function deleteAdminUser(token: string, id: string): Promise<void> {
  await apiFetch(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }, token);
}

export async function fetchAdminBootstrap(token: string): Promise<AdminBootstrapPayload> {
  return apiFetch('/api/admin/bootstrap', {}, token);
}

export async function saveAdminSettings(token: string, settings: SiteSettings): Promise<{ settings: SiteSettings }> {
  return apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settings) }, token);
}

export async function claimDevHead(token: string): Promise<DevTeamStatus> {
  return apiFetch('/api/admin/dev/claim', { method: 'POST' }, token);
}

export async function saveDevTheme(token: string, theme: ThemeConfig): Promise<{ theme: ThemeConfig }> {
  return apiFetch('/api/admin/dev/theme', { method: 'PUT', body: JSON.stringify(theme) }, token);
}

export async function patchBookingStatus(
  token: string,
  id: string,
  status: BookingStatus,
  internalNotes: string
): Promise<void> {
  await apiFetch(
    `/api/admin/bookings/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify({ status, internalNotes }) },
    token
  );
}

export async function deleteBookingRecord(token: string, id: string): Promise<void> {
  await apiFetch(`/api/admin/bookings/${encodeURIComponent(id)}`, { method: 'DELETE' }, token);
}

export async function patchInquiryStatus(
  token: string,
  id: string,
  status: InquiryRecord['status']
): Promise<void> {
  await apiFetch(
    `/api/admin/inquiries/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify({ status }) },
    token
  );
}

export async function deleteInquiryRecord(token: string, id: string): Promise<void> {
  await apiFetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, { method: 'DELETE' }, token);
}

export async function saveContentRecord(
  token: string,
  collection: string,
  id: string,
  data: Record<string, unknown>
): Promise<void> {
  await apiFetch(
    `/api/admin/content/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`,
    { method: 'PUT', body: JSON.stringify(data) },
    token
  );
}

export async function deleteContentRecord(token: string, collection: string, id: string): Promise<void> {
  await apiFetch(
    `/api/admin/content/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token
  );
}
