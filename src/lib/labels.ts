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
  SPECIALTY_COFFEE: 'Specialty Coffee',
  WARKOP_WEDANGAN: 'Warkop & Wedangan',
  COFFEE_EATERY: 'Coffee & Eatery',
  COWORKING_STUDY: 'Coworking / Study',
};

export function formatEnumLabel(
  map: Record<string, string>,
  value?: string | null,
  fallback = '-'
): string {
  if (!value) return fallback;
  return map[value.toUpperCase()] || value;
}
