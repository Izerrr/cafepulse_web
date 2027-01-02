'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { adminApi } from '@/lib/adminApi';
import {
  TEAM_DIVISIONS,
  TEAM_DIVISION_MAP,
  TeamDivision,
  TeamMember,
} from '@/lib/team';
import TeamAvatar from '@/components/team/TeamAvatar';

interface AdminTeamTabProps {
  members: TeamMember[];
  migrated: boolean;
  onRefresh: () => Promise<void>;
  flash: (msg: string) => void;
  setDataError: (msg: string | null) => void;
}

interface FormState {
  name: string;
  role: string;
  division: TeamDivision;
  secondary_division: '' | TeamDivision;
  bio: string;
  avatar_url: string;
  profile_url: string;
  sort_order: string;
  is_active: boolean;
  user_id: string;
}

const EMPTY_FORM: FormState = {
  name: '',
  role: '',
  division: 'field',
  secondary_division: '',
  bio: '',
  avatar_url: '',
  profile_url: '',
  sort_order: '0',
  is_active: true,
  user_id: '',
};

export default function AdminTeamTab({
  members,
  migrated,
  onRefresh,
  flash,
  setDataError,
}: AdminTeamTabProps) {
  const [divisionFilter, setDivisionFilter] = useState<'ALL' | TeamDivision>('ALL');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const filteredMembers = useMemo(() => {
    const list =
      divisionFilter === 'ALL'
        ? members
        : members.filter(
            (m) =>
              m.division === divisionFilter ||
              m.secondary_division === divisionFilter
          );
    return [...list].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  }, [members, divisionFilter]);

  const activeCount = useMemo(
    () => members.filter((m) => m.is_active).length,
    [members]
  );

  const openCreate = () => {
    setEditingId(null);
    const nextOrder =
      members.length > 0 ? Math.max(...members.map((m) => m.sort_order)) + 1 : 0;
    setForm({ ...EMPTY_FORM, sort_order: String(nextOrder) });
    setShowForm(true);
    setDataError(null);
  };

  const openEdit = (member: TeamMember) => {
    setEditingId(member.id);
    setForm({
      name: member.name,
      role: member.role,
      division: member.division,
      secondary_division: member.secondary_division || '',
      bio: member.bio || '',
      avatar_url: member.avatar_url || '',
      profile_url: member.profile_url || '',
      sort_order: String(member.sort_order ?? 0),
      is_active: member.is_active,
      user_id: member.user_id ? String(member.user_id) : '',
    });
    setShowForm(true);
    setDataError(null);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setDataError(null);
    try {
      const payload = {
        name: form.name.trim(),
        role: form.role.trim(),
        division: form.division,
        secondary_division:
          form.secondary_division && form.secondary_division !== form.division
            ? form.secondary_division
            : null,
        bio: form.bio.trim() || null,
        avatar_url: form.avatar_url.trim() || null,
        profile_url: form.profile_url.trim() || null,
        sort_order: Number(form.sort_order || 0),
        is_active: form.is_active,
        user_id: form.user_id.trim() ? Number(form.user_id.trim()) : null,
      };
      if (editingId !== null) {
        await adminApi.updateTeamMember(editingId, payload);
        flash(`Data "${payload.name}" diperbarui.`);
      } else {
        await adminApi.createTeamMember(payload);
        flash(`Anggota "${payload.name}" ditambahkan ke tim.`);
      }
      closeForm();
      await onRefresh();
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal menyimpan data tim.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (member: TeamMember) => {
    setBusyId(member.id);
    setDataError(null);
    try {
      await adminApi.updateTeamMember(member.id, { is_active: !member.is_active });
      flash(
        !member.is_active
          ? `"${member.name}" ditampilkan di web publik.`
          : `"${member.name}" disembunyikan dari web publik.`
      );
      await onRefresh();
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal mengubah status tampil.');
    } finally {
      setBusyId(null);
    }
  };

  const handleNudgeOrder = async (member: TeamMember, delta: number) => {
    setBusyId(member.id);
    setDataError(null);
    try {
      await adminApi.updateTeamMember(member.id, {
        sort_order: (member.sort_order ?? 0) + delta,
      });
      await onRefresh();
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal mengubah urutan.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (member: TeamMember) => {
    setBusyId(member.id);
    setDataError(null);
    try {
      await adminApi.deleteTeamMember(member.id);
      setConfirmDeleteId(null);
      flash(`Anggota "${member.name}" dihapus.`);
      await onRefresh();
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal menghapus anggota tim.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {!migrated && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          Tabel <code>cafepulse.team_members</code> belum tersedia di database server ini.
          Jalankan migrasi <code>005_team_members.sql</code> terlebih dahulu.
        </div>
      )}

      {/* Header + Filter Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-canvas-border bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-crema-600" strokeWidth={1.75} />
            <h2 className="text-sm font-bold text-roast-900">Direktori Tim CafePulse</h2>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
              {activeCount} aktif / {members.length} total
            </span>
          </div>
          <p className="text-xs text-roast-500">
            Anggota aktif tampil otomatis di halaman utama dan <strong>/tentang</strong>,
            dikelompokkan per divisi.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          disabled={!migrated}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-roast-900 px-4 py-2 text-xs font-semibold text-white hover:bg-crema-500 disabled:opacity-50 transition-colors shrink-0"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Tambah Anggota</span>
        </button>
      </div>

      {/* Create / Edit Form Card */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-crema-200 bg-white p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-canvas-border pb-3">
            <h3 className="text-sm font-bold text-roast-900">
              {editingId !== null ? 'Edit Anggota Tim' : 'Tambah Anggota Tim'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Tutup form"
              className="rounded-full p-1 text-roast-500 hover:bg-canvas-surface hover:text-roast-900"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-roast-800">Nama *</label>
              <input
                type="text"
                required
                maxLength={120}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Nama panggilan atau lengkap"
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs text-roast-900 focus:border-crema-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-roast-800">Peran / Jabatan *</label>
              <input
                type="text"
                required
                maxLength={120}
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                placeholder="Mis. Koordinator Banjarsari"
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs text-roast-900 focus:border-crema-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-roast-800">Divisi Utama *</label>
              <select
                value={form.division}
                onChange={(e) => {
                  const nextDiv = e.target.value as TeamDivision;
                  setForm((f) => ({
                    ...f,
                    division: nextDiv,
                    secondary_division:
                      f.secondary_division === nextDiv ? '' : f.secondary_division,
                  }));
                }}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs text-roast-900 focus:border-crema-500 focus:bg-white focus:outline-none"
              >
                {TEAM_DIVISIONS.map((div) => (
                  <option key={div.id} value={div.id}>
                    {div.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-roast-800">
                Divisi Kedua (opsional)
              </label>
              <select
                value={form.secondary_division}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    secondary_division: e.target.value as '' | TeamDivision,
                  }))
                }
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs text-roast-900 focus:border-crema-500 focus:bg-white focus:outline-none"
              >
                <option value="">Tidak ada</option>
                {TEAM_DIVISIONS.filter((d) => d.id !== form.division).map((div) => (
                  <option key={div.id} value={div.id}>
                    {div.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-roast-800">
                URL Foto Profil (opsional)
              </label>
              <input
                type="url"
                value={form.avatar_url}
                onChange={(e) => setForm((f) => ({ ...f, avatar_url: e.target.value }))}
                placeholder="https://..."
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs text-roast-900 focus:border-crema-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-roast-800">
                Tautan Profil / Sosmed (opsional)
              </label>
              <input
                type="url"
                value={form.profile_url}
                onChange={(e) => setForm((f) => ({ ...f, profile_url: e.target.value }))}
                placeholder="https://instagram.com/..."
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs text-roast-900 focus:border-crema-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-roast-800">Urutan</label>
                <input
                  type="number"
                  value={form.sort_order}
                  onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
                  className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs text-roast-900 focus:border-crema-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-roast-800">
                  ID User (nanti)
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.user_id}
                  onChange={(e) => setForm((f) => ({ ...f, user_id: e.target.value }))}
                  placeholder="Opsional"
                  className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs text-roast-900 focus:border-crema-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-roast-800">
              Catatan singkat / Bio (opsional, maks. 280 karakter)
            </label>
            <textarea
              rows={2}
              maxLength={280}
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="Satu kalimat singkat tentang fokus atau area yang dipegang."
              className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs text-roast-900 focus:border-crema-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-roast-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                className="h-4 w-4 accent-crema-500"
              />
              <span>Tampilkan di halaman publik</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-full border border-canvas-border px-4 py-2 text-xs font-semibold text-roast-700 hover:border-roast-900"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-crema-500 px-5 py-2 text-xs font-semibold text-white hover:bg-crema-600 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{editingId !== null ? 'Simpan Perubahan' : 'Tambah Anggota'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Division Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setDivisionFilter('ALL')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            divisionFilter === 'ALL'
              ? 'bg-roast-900 text-white'
              : 'border border-canvas-border bg-white text-roast-700 hover:border-crema-500'
          }`}
        >
          Semua ({members.length})
        </button>
        {TEAM_DIVISIONS.map((div) => {
          const count = members.filter(
            (m) => m.division === div.id || m.secondary_division === div.id
          ).length;
          return (
            <button
              key={div.id}
              type="button"
              onClick={() => setDivisionFilter(div.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                divisionFilter === div.id
                  ? 'bg-roast-900 text-white'
                  : 'border border-canvas-border bg-white text-roast-700 hover:border-crema-500'
              }`}
            >
              {div.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Member List */}
      {filteredMembers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-canvas-border bg-white p-10 text-center space-y-2">
          <Users className="mx-auto h-8 w-8 text-roast-300" strokeWidth={1.75} />
          <p className="text-sm font-bold text-roast-900">
            {members.length === 0
              ? 'Belum ada anggota tim terdaftar'
              : 'Belum ada anggota di divisi ini'}
          </p>
          <p className="text-xs text-roast-500">
            Klik <strong>Tambah Anggota</strong> untuk mulai menampilkan tim di halaman Tentang.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredMembers.map((member) => {
            const divInfo = TEAM_DIVISION_MAP[member.division];
            const secInfo =
              member.secondary_division &&
              member.secondary_division !== member.division
                ? TEAM_DIVISION_MAP[member.secondary_division]
                : null;
            const isBusy = busyId === member.id;
            return (
              <div
                key={member.id}
                className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                  member.is_active
                    ? 'border-canvas-border bg-white'
                    : 'border-dashed border-canvas-border bg-canvas-surface/70 opacity-80'
                }`}
              >
                <div className="flex items-start gap-3">
                  <TeamAvatar
                    name={member.name}
                    division={member.division}
                    avatarUrl={member.avatar_url}
                    size="md"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="truncate text-sm font-bold text-roast-900">
                        {member.name}
                      </h3>
                      {!member.is_active && (
                        <span className="rounded-full bg-roast-200 px-2 py-0.5 font-mono text-[10px] font-semibold text-roast-700">
                          Tersembunyi
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-crema-600">{member.role}</p>
                    <p className="text-[11px] font-mono text-roast-500">
                      {divInfo?.label || member.division}
                      {secInfo ? ` · + ${secInfo.shortLabel}` : ''} &middot; Urutan{' '}
                      {member.sort_order}
                      {member.user_id ? ` · User #${member.user_id}` : ''}
                    </p>
                    {member.bio && (
                      <p className="pt-1 text-xs leading-relaxed text-roast-600">
                        {member.bio}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-canvas-border pt-2.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleNudgeOrder(member, -1)}
                      aria-label="Naikkan urutan"
                      className="rounded-lg border border-canvas-border p-1.5 text-roast-600 hover:border-roast-900 hover:text-roast-900 disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleNudgeOrder(member, 1)}
                      aria-label="Turunkan urutan"
                      className="rounded-lg border border-canvas-border p-1.5 text-roast-600 hover:border-roast-900 hover:text-roast-900 disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleActive(member)}
                      className="inline-flex items-center gap-1 rounded-lg border border-canvas-border px-2.5 py-1.5 text-[11px] font-semibold text-roast-700 hover:border-crema-500 disabled:opacity-40"
                    >
                      {member.is_active ? (
                        <>
                          <EyeOff className="h-3 w-3" strokeWidth={1.75} />
                          <span>Sembunyikan</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3 w-3" strokeWidth={1.75} />
                          <span>Tampilkan</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEdit(member)}
                      className="inline-flex items-center gap-1 rounded-lg border border-canvas-border px-2.5 py-1.5 text-[11px] font-semibold text-roast-800 hover:border-crema-500 disabled:opacity-40"
                    >
                      <Pencil className="h-3 w-3" strokeWidth={1.75} />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId === member.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(member)}
                          className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-700 disabled:opacity-40"
                        >
                          Yakin Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-canvas-border px-2 py-1.5 text-[11px] text-roast-600 hover:bg-canvas-surface"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(member.id)}
                        aria-label="Hapus anggota"
                        className="rounded-lg border border-canvas-border p-1.5 text-rose-600 hover:border-rose-300 hover:bg-rose-50 disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
