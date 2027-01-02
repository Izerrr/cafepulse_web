import {
  clearAdminToken,
  getAdminToken,
  setAdminToken,
} from '@/lib/api';
import { Cafe, CafeReview, MapsPlaceCandidate } from '@/types/cafe';
import { TeamMember, TeamMemberInput } from '@/lib/team';

const PRIMARY_API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://api.cafepulse.izerworks.my.id';
const FALLBACK_API_URL = 'https://cafepulse-api.vercel.app';

export interface AdminAnalytics {
  total_cafes: number;
  mvp_target?: number;
  by_moderation_status: Record<string, number>;
  by_cluster: Record<string, number>;
  by_district: Record<string, number>;
  total_reviews: number;
  pending_suggestions: number;
  avg_wifi_mbps: number | null;
  avg_completeness_pct: number;
  low_completeness_count?: number;
  unsafaried_count?: number;
  completeness_by_cafe_id?: Record<string, number>;
  data_coverage?: {
    wifi_measured: number;
    no_wifi: number;
    smoking_area: number;
    parking_info: number;
    live_music: number;
    late_night_or_24h: number;
    district_filled: number;
  };
  crowd_reports_7d?: {
    total: number;
    by_status: {
      LOW: number;
      MODERATE: number;
      FULL: number;
    };
    top_cafes: Array<{
      cafe_id: number;
      name: string;
      count: number;
    }>;
  };
  stale_cafes_over_90d: number;
  events_last_30d: Record<string, number>;
  gmaps_parses_today: number;
  gmaps_daily_limit: number;
}

export interface CafeSuggestion {
  id: number;
  maps_url: string;
  note: string | null;
  submitter_name: string | null;
  status: 'pending' | 'reviewed' | 'rejected';
  created_at: string | null;
}

export interface AdminAuditQueue {
  cafes: Array<Cafe & { completeness_pct?: number }>;
  suggestions: CafeSuggestion[];
}

export interface AdminSettingEntry {
  key: string;
  value: unknown;
  updated_at: string | null;
  updated_by: string | null;
}

export interface AdminAuditLog {
  id: number;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string | null;
  created_at: string | null;
}

export interface AdminHealth {
  database_ok: boolean;
  db_latency_ms: number;
  require_write_auth: boolean;
  admin_auth_configured: boolean;
  allow_legacy_pin: boolean;
  migration_002_tables: Record<string, boolean>;
  cafe_columns_present: string[];
}

export type ImportMode = 'cafes' | 'reviews';

export interface ImportParseResult {
  filename: string;
  headers: string[];
  rows: Array<Record<string, string>>;
  total_rows: number;
}

export interface ImportPreviewRow {
  row_index: number;
  status: 'ready' | 'duplicate' | 'unmatched' | 'error';
  reason: string;
  existing_cafe_id?: number;
  data: Record<string, unknown>;
}

export interface ImportPreviewResult {
  mode: ImportMode;
  counts: {
    ready: number;
    duplicate: number;
    unmatched: number;
    error: number;
  };
  rows: ImportPreviewRow[];
}

export interface ImportCommitResult {
  inserted: number;
  skipped: number;
  suggestions_created: number;
}

class AdminApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function fetchWithTimeout(url: string, options?: RequestInit, timeoutMs = 15000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function adminFetch<T>(
  endpoint: string,
  options?: RequestInit,
  timeoutMs = 15000
): Promise<T> {
  const token = getAdminToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let lastErr: Error | null = null;
  for (const base of [PRIMARY_API_URL, FALLBACK_API_URL]) {
    try {
      const res = await fetchWithTimeout(`${base}${endpoint}`, { ...options, headers }, timeoutMs);
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const err = new AdminApiError(
          body?.message || body?.error || `HTTP ${res.status}`,
          res.status
        );
        if (res.status >= 400 && res.status < 500 && res.status !== 404) {
          throw err;
        }
        lastErr = err;
        continue;
      }
      return body as T;
    } catch (err) {
      if (err instanceof AdminApiError && err.status >= 400 && err.status < 500 && err.status !== 404) {
        throw err;
      }
      lastErr = err instanceof Error ? err : new Error('Koneksi ke server gagal.');
    }
  }
  throw lastErr || new Error('Tidak bisa menghubungi server backend.');
}

export const adminApi = {
  async login(email: string, password: string): Promise<{ email: string; role: string }> {
    const res = await adminFetch<{
      status: string;
      token: string;
      admin: { email: string; role: string };
    }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAdminToken(res.token);
    return res.admin;
  },

  logout() {
    clearAdminToken();
  },

  async me(): Promise<{ email: string; role: string }> {
    const res = await adminFetch<{ admin: { email: string; role: string } }>(
      '/api/admin/auth/me'
    );
    return res.admin;
  },

  async getAnalytics(): Promise<AdminAnalytics> {
    const res = await adminFetch<{ data: AdminAnalytics }>('/api/admin/analytics');
    return res.data;
  },

  async getAuditQueue(): Promise<AdminAuditQueue> {
    const res = await adminFetch<{ data: AdminAuditQueue }>('/api/admin/audit-queue');
    return res.data;
  },

  async updateSuggestionStatus(
    id: number,
    status: 'pending' | 'reviewed' | 'rejected'
  ): Promise<void> {
    await adminFetch(`/api/admin/suggestions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async moderateCafe(
    id: number,
    moderation_status: 'pending' | 'audited' | 'rejected'
  ): Promise<void> {
    await adminFetch(`/api/admin/cafes/${id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ moderation_status }),
    });
  },

  async verifyCafeNow(id: number): Promise<{ last_audited_at: string; message: string }> {
    return adminFetch(`/api/admin/cafes/${id}/verify-now`, {
      method: 'POST',
    });
  },

  async listAllCafes(): Promise<Cafe[]> {
    const res = await adminFetch<{ data: Cafe[] }>('/api/cafes?include_unverified=true');
    return res.data || [];
  },

  async deleteCafe(id: number): Promise<void> {
    await adminFetch(`/api/cafes/${id}`, { method: 'DELETE' });
  },

  async listReviews(): Promise<CafeReview[]> {
    const res = await adminFetch<{ data: CafeReview[] }>('/api/admin/reviews');
    return res.data || [];
  },

  async deleteReview(id: number): Promise<void> {
    await adminFetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
  },

  async getSettings(): Promise<{ migrated: boolean; data: Record<string, AdminSettingEntry> }> {
    return adminFetch('/api/admin/settings');
  },

  async updateSettings(payload: Record<string, unknown>): Promise<void> {
    await adminFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async getAuditLogs(): Promise<AdminAuditLog[]> {
    const res = await adminFetch<{ data: AdminAuditLog[] }>('/api/admin/audit-logs');
    return res.data || [];
  },

  async getHealth(): Promise<AdminHealth> {
    const res = await adminFetch<{ data: AdminHealth }>('/api/admin/health');
    return res.data;
  },

  async parseGmapsUrl(url: string): Promise<{
    already_synced: boolean;
    candidate: MapsPlaceCandidate;
  }> {
    return adminFetch('/api/gmaps/parse', {
      method: 'POST',
      body: JSON.stringify({ url }),
    });
  },

  async createCafe(payload: Record<string, unknown>): Promise<Cafe> {
    const res = await adminFetch<{ data: Cafe }>('/api/cafes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async updateCafe(id: number, payload: Record<string, unknown>): Promise<Cafe> {
    const res = await adminFetch<{ data: Cafe }>(`/api/cafes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async bulkModerate(
    ids: number[],
    moderation_status: 'pending' | 'audited' | 'rejected'
  ): Promise<{ updated: number }> {
    return adminFetch('/api/admin/cafes/bulk-moderate', {
      method: 'POST',
      body: JSON.stringify({ ids, moderation_status }),
    });
  },

  async bulkDelete(ids: number[]): Promise<{ deleted: number }> {
    return adminFetch('/api/admin/cafes/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  async parseImportFile(file: File): Promise<ImportParseResult> {
    const token = getAdminToken();
    const formData = new FormData();
    formData.append('file', file);
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    let lastErr: Error | null = null;
    for (const base of [PRIMARY_API_URL, FALLBACK_API_URL]) {
      try {
        const res = await fetchWithTimeout(
          `${base}/api/admin/import/parse`,
          {
            method: 'POST',
            headers,
            body: formData,
          },
          20000
        );
        const body = await res.json().catch(() => null);
        if (!res.ok) {
          const err = new AdminApiError(
            body?.message || body?.error || `HTTP ${res.status}`,
            res.status
          );
          if (res.status >= 400 && res.status < 500 && res.status !== 404) {
            throw err;
          }
          lastErr = err;
          continue;
        }
        return body.data as ImportParseResult;
      } catch (err) {
        if (err instanceof AdminApiError && err.status >= 400 && err.status < 500 && err.status !== 404) {
          throw err;
        }
        lastErr = err instanceof Error ? err : new Error('Gagal mengunggah file.');
      }
    }
    throw lastErr || new Error('Tidak bisa menghubungi server backend.');
  },

  async previewImport(
    mode: ImportMode,
    rows: Array<Record<string, string>>,
    column_map: Record<string, string>
  ): Promise<ImportPreviewResult> {
    const res = await adminFetch<{ data: ImportPreviewResult }>(
      '/api/admin/import/preview',
      {
        method: 'POST',
        body: JSON.stringify({ mode, rows, column_map }),
      },
      30000
    );
    return res.data;
  },

  async commitImport(payload: {
    mode: ImportMode;
    items: ImportPreviewRow[];
    default_status?: 'pending' | 'audited';
    create_suggestions_for_unmatched?: boolean;
  }): Promise<{ data: ImportCommitResult; message: string }> {
    return adminFetch(
      '/api/admin/import/commit',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      60000
    );
  },

  async listTeam(): Promise<{ data: TeamMember[]; migrated: boolean }> {
    return adminFetch<{ data: TeamMember[]; migrated: boolean }>('/api/admin/team');
  },

  async createTeamMember(payload: TeamMemberInput): Promise<TeamMember> {
    const res = await adminFetch<{ data: TeamMember }>('/api/admin/team', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async updateTeamMember(
    id: number,
    payload: Partial<TeamMemberInput>
  ): Promise<TeamMember> {
    const res = await adminFetch<{ data: TeamMember }>(`/api/admin/team/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async deleteTeamMember(id: number): Promise<void> {
    await adminFetch(`/api/admin/team/${id}`, {
      method: 'DELETE',
    });
  },
};
