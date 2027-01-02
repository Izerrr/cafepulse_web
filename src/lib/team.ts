export type TeamDivision =
  | 'lead'
  | 'community'
  | 'editorial'
  | 'tech'
  | 'field'
  | 'data_qa';

export interface TeamMember {
  id: number;
  name: string;
  role: string;
  division: TeamDivision;
  secondary_division?: TeamDivision | null;
  bio?: string | null;
  avatar_url?: string | null;
  profile_url?: string | null;
  sort_order: number;
  is_active: boolean;
  user_id?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface TeamMemberInput {
  name: string;
  role: string;
  division: TeamDivision;
  secondary_division?: TeamDivision | null;
  bio?: string | null;
  avatar_url?: string | null;
  profile_url?: string | null;
  sort_order?: number;
  is_active?: boolean;
  user_id?: number | null;
}

export const TEAM_DIVISIONS: Array<{
  id: TeamDivision;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'lead',
    label: 'Pengarah',
    shortLabel: 'Pengarah',
    description: 'Menjaga arah produk, prioritas kota, dan keputusan utama CafePulse.',
  },
  {
    id: 'community',
    label: 'Kabar & Kemitraan',
    shortLabel: 'Kabar & Mitra',
    description: 'Mengurus komunikasi publik, komunitas kopi Solo, dan kerja sama dengan kedai.',
  },
  {
    id: 'editorial',
    label: 'Konten & Visual',
    shortLabel: 'Konten',
    description: 'Mendokumentasikan suasana tempat, foto lapangan, dan catatan ulasan.',
  },
  {
    id: 'tech',
    label: 'Produk & Teknis',
    shortLabel: 'Teknis',
    description: 'Membangun peta interaktif, panel kurasi, API, dan keandalan server.',
  },
  {
    id: 'field',
    label: 'Kurator Lapangan',
    shortLabel: 'Lapangan',
    description: 'Mampir langsung ke kafe dan warkop untuk mencatat Wi-Fi, colokan, dan fasilitas.',
  },
  {
    id: 'data_qa',
    label: 'Kualitas Data',
    shortLabel: 'Data & QA',
    description: 'Memeriksa antrean lokasi baru, memperbarui jam buka, dan meninjau laporan warga.',
  },
];

export const TEAM_DIVISION_MAP: Record<
  TeamDivision,
  (typeof TEAM_DIVISIONS)[number]
> = TEAM_DIVISIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<TeamDivision, (typeof TEAM_DIVISIONS)[number]>
);

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isSafeHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
