export const WIFI_POLICY_LABELS: Record<string, string> = {
  FREE: 'Wi-Fi Bebas',
  VOUCHER: 'Voucher per Struk',
  TIME_LIMITED: 'Batas Durasi',
};

export const SEATING_TYPE_LABELS: Record<string, string> = {
  SOFA: 'Sofa',
  WOODEN: 'Meja Kayu',
  BAR: 'Bar',
  OUTDOOR: 'Outdoor',
  MIXED: 'Campuran',
};

export const PRICE_TIER_LABELS: Record<string, string> = {
  BUDGET: 'Budget (<20k)',
  MID: 'Menengah (20–35k)',
  PREMIUM: 'Premium (>35k)',
};

export const SMOKING_AREA_LABELS: Record<string, string> = {
  NONE: 'Bebas Rokok',
  OUTDOOR: 'Smoking Outdoor',
  INDOOR_SEPARATED: 'Ruang Merokok Terpisah',
  INDOOR_ALL: 'Indoor Bebas Merokok',
};

export const PARKING_INFO_LABELS: Record<string, string> = {
  MOTOR_ONLY: 'Parkir Motor',
  CAR_LIMITED: 'Mobil Terbatas',
  CAR_SPACIOUS: 'Parkir Mobil Luas',
};

export const CROWD_LABELS: Record<string, string> = {
  LOW: 'Sepi',
  MODERATE: 'Sedang',
  FULL: 'Ramai',
  HIGH: 'Ramai',
};

export const PLUG_LABELS: Record<string, string> = {
  PLENTY: 'Banyak',
  LIMITED: 'Terbatas',
  NONE: 'Tidak Ada',
};

export const NOISE_LABELS: Record<string, string> = {
  QUIET: 'Tenang',
  MODERATE: 'Sedang',
  NOISY: 'Ramai',
};

export const CLUSTER_LABELS: Record<string, string> = {
  COFFEE_SHOP: 'Kafe Umum / Nongkrong',
  SPECIALTY_COFFEE: 'Specialty / Slow Bar',
  WARKOP_WEDANGAN: 'Warkop / Wedangan',
  COFFEE_EATERY: 'Coffee & Eatery',
  BAKERY_DESSERT: 'Bakery / Pastry / Non-Kopi',
  COWORKING_STUDY: 'Coworking / Study',
};

export const CLUSTER_OPTIONS: Array<{ value: string; label: string; description: string }> = [
  {
    value: 'COFFEE_SHOP',
    label: 'Kafe Umum / Nongkrong',
    description: 'Kafe harian, kopi susu, tempat nugas santai (mayoritas kafe biasa).',
  },
  {
    value: 'SPECIALTY_COFFEE',
    label: 'Specialty / Slow Bar',
    description: 'Punya roastery sendiri, manual brew, atau kurasi single origin yang jelas.',
  },
  {
    value: 'COFFEE_EATERY',
    label: 'Coffee & Eatery',
    description: 'Menu makanan berat sama kuatnya dengan kopi (kafe-resto).',
  },
  {
    value: 'WARKOP_WEDANGAN',
    label: 'Warkop / Wedangan',
    description: 'Santai merakyat, kopitiam, atau angkringan modern.',
  },
  {
    value: 'BAKERY_DESSERT',
    label: 'Bakery / Pastry / Non-Kopi',
    description: 'Fokus roti, cake, gelato, matcha, atau teh.',
  },
  {
    value: 'COWORKING_STUDY',
    label: 'Coworking / Study',
    description: 'Dirancang khusus kerja/belajar (meja besar, sunyi, paket durasi).',
  },
];

export const SOLO_DISTRICTS = ['Banjarsari', 'Laweyan', 'Jebres', 'Pasar Kliwon', 'Serengan'];
export const SOLO_RAYA_DISTRICTS = [
  'Colomadu',
  'Kartasura',
  'Solo Baru',
  'Baki',
  'Gatak',
  'Sukoharjo',
];

export const CAPACITY_LABELS: Record<string, string> = {
  SMALL: 'Kecil (< 20 kursi)',
  MEDIUM: 'Sedang (20–50 kursi)',
  LARGE: 'Besar (50+ kursi)',
};

export const PARK_LEVEL_LABELS: Record<string, string> = {
  NONE: 'Tidak ada',
  LIMITED: 'Terbatas',
  SPACIOUS: 'Lega',
};

export function formatPriceRange(range?: { min: number; max: number } | null): string | null {
  if (!range) return null;
  const fmt = (n: number) => `Rp ${(n / 1000).toLocaleString('id-ID')}k`;
  if (range.min === range.max) return fmt(range.min);
  return `${fmt(range.min)}–${fmt(range.max)}`;
}

export function detectSoloDistrict(text?: string | null): string | null {
  if (!text) return null;
  const lower = text.toLowerCase();
  for (const d of [...SOLO_DISTRICTS, ...SOLO_RAYA_DISTRICTS]) {
    if (lower.includes(d.toLowerCase())) return d;
  }
  if (lower.includes('grogol')) return 'Solo Baru';
  return null;
}

export function formatEnumLabel(
  map: Record<string, string>,
  value?: string | null,
  fallback = '-'
): string {
  if (!value) return fallback;
  return map[value.toUpperCase()] || value;
}
