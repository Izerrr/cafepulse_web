export type CrowdDensity = 'LOW' | 'MODERATE' | 'FULL';
export type WifiStability = 'EXCELLENT' | 'FAIR' | 'POOR';
export type PlugScore = 'PLENTY' | 'LIMITED' | 'NONE';
export type NoiseLevel = 'QUIET' | 'MODERATE' | 'NOISY';
export type CafeCluster =
  | 'COFFEE_SHOP'
  | 'SPECIALTY_COFFEE'
  | 'WARKOP_WEDANGAN'
  | 'COFFEE_EATERY'
  | 'BAKERY_DESSERT'
  | 'COWORKING_STUDY';
export type CapacityTier = 'SMALL' | 'MEDIUM' | 'LARGE';
export type ParkLevel = 'NONE' | 'LIMITED' | 'SPACIOUS';

export interface PriceRange {
  min: number;
  max: number;
}

export interface CafePhoto {
  url: string;
  tag?: string | null;
  caption?: string | null;
  credit?: string | null;
}

export interface CafeSpecsDetail {
  price?: {
    drink?: PriceRange | null;
    food?: PriceRange | null;
    pastry?: PriceRange | null;
  };
  seating_zones?: string[];
  capacity_tier?: CapacityTier | null;
  zone_notes?: string | null;
  plug_details?: string[];
  smoking_areas?: string[];
  parking?: {
    motor?: ParkLevel | null;
    car?: ParkLevel | null;
  };
  has_toilet_clean?: boolean;
  photos?: CafePhoto[];
}
export type ModerationStatus = 'pending' | 'audited' | 'rejected';
export type WifiPolicy = 'FREE' | 'VOUCHER' | 'TIME_LIMITED';
export type SeatingType = 'SOFA' | 'WOODEN' | 'BAR' | 'OUTDOOR' | 'MIXED';
export type PriceTier = 'BUDGET' | 'MID' | 'PREMIUM';
export type SmokingArea = 'NONE' | 'OUTDOOR' | 'INDOOR_SEPARATED' | 'INDOOR_ALL';
export type ParkingInfo = 'MOTOR_ONLY' | 'CAR_LIMITED' | 'CAR_SPACIOUS';

export interface LivePulse {
  consensus: CrowdDensity;
  total_reports: number;
  counts: {
    LOW: number;
    MODERATE: number;
    FULL: number;
  };
  last_reported_at: string;
  window_hours: number;
}

export interface CafeAmenities {
  id?: number;
  cafe_id?: number;
  has_wifi?: boolean;
  wifi_speed_mbps: number;
  wifi_stability: WifiStability | string;
  plug_score: PlugScore | string;
  noise_level: NoiseLevel | string;
  wifi_policy?: WifiPolicy | null;
  seating_type?: SeatingType | null;
  price_tier?: PriceTier | null;
  has_live_music?: boolean;
  live_music_schedule?: string | null;
  smoking_area?: SmokingArea | null;
  parking_info?: ParkingInfo | null;
  has_outdoor: boolean;
  air_conditioned: boolean;
  has_prayer_room: boolean;
  specs_detail?: CafeSpecsDetail | null;
  updated_at?: string;
}

export interface CafeReview {
  id: number;
  cafe_id: number;
  user_id?: number | null;
  reviewer_name?: string;
  rating: number;
  comment: string;
  verified_wifi_speed?: number;
  verified_crowd?: CrowdDensity | string;
  created_at: string;
}

export interface Cafe {
  id: number;
  slug?: string | null;
  name: string;
  address: string;
  category?: 'CAFE' | 'WARKOP' | 'RESTO' | string;
  cluster?: CafeCluster | null;
  moderation_status?: ModerationStatus | null;
  last_audited_at?: string | null;
  district?: string | null;
  latitude: number;
  longitude: number;
  opening_hours: string;
  crowd_density: CrowdDensity | string;
  is_active: boolean;
  owner_id?: number;
  rating?: number | null;
  total_reviews: number;
  google_place_id?: string | null;
  google_maps_url?: string | null;
  google_rating?: number | null;
  google_total_reviews?: number | null;
  created_at: string;
  updated_at: string;
  amenities?: CafeAmenities;
  reviews?: CafeReview[];
  live_pulse?: LivePulse | null;
}

import { ChangelogEntry } from '@/lib/changelog';

export interface PublicSettings {
  public_reviews_enabled: boolean;
  public_map_scan_enabled: boolean;
  maintenance_banner: string;
  default_map_engine: 'leaflet' | 'google';
  hero_announcement: string;
  changelog_entries?: ChangelogEntry[];
}

export interface SuggestionInput {
  maps_url: string;
  note?: string;
  submitter_name?: string;
  website?: string;
}

export type SiteEventType =
  | 'view_map'
  | 'open_cafe_detail'
  | 'click_directions'
  | 'apply_filter'
  | 'search_query';

export interface SiteEventInput {
  event_type: SiteEventType;
  cafe_id?: number;
  metadata?: Record<string, unknown>;
}

export interface SystemStatus {
  database: string;
  schema: string;
  stats: {
    active_cafes: number;
  };
  status: 'success' | 'error';
}

export interface CafeListResponse {
  data: Cafe[];
  status: string;
  total: number;
}

export interface CafeDetailResponse {
  data: Cafe;
  status: string;
}

export interface CreateCafeInput {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  opening_hours: string;
  crowd_density: CrowdDensity;
  category?: 'CAFE' | 'WARKOP' | 'RESTO';
  district?: string;
  google_place_id?: string;
  google_maps_url?: string;
  amenities: {
    wifi_speed_mbps: number;
    wifi_stability: WifiStability;
    plug_score: PlugScore;
    noise_level: NoiseLevel;
    has_outdoor: boolean;
    air_conditioned: boolean;
    has_prayer_room: boolean;
  };
}

export interface UpdateCafeInput {
  name?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  opening_hours?: string;
  crowd_density?: CrowdDensity;
  category?: 'CAFE' | 'WARKOP' | 'RESTO';
  district?: string;
  google_place_id?: string;
  google_maps_url?: string;
  is_active?: boolean;
  amenities?: Partial<CafeAmenities>;
}

export interface FilterState {
  search: string;
  crowdDensity: 'ALL' | CrowdDensity;
  minWifiSpeed: number;
  plugScore: 'ALL' | PlugScore;
  noiseLevel: 'ALL' | NoiseLevel;
  acOnly: boolean;
  outdoorOnly: boolean;
  prayerRoomOnly: boolean;
}

export interface CreateReviewInput {
  rating: number;
  comment: string;
  verified_wifi_speed?: number;
  verified_crowd?: CrowdDensity;
  reviewer_name?: string;
}

export type PlaceCategory = 'cafe' | 'warkop' | 'resto';

export interface MapsPlaceCandidate {
  id: string;
  name: string;
  address: string;
  district?: string | null;
  latitude: number;
  longitude: number;
  opening_hours?: string;
  rating?: number;
  total_reviews?: number;
  google_maps_url?: string;
  resolved_url?: string;
  place_id?: string;
  category?: PlaceCategory;
  coordinate_estimated?: boolean;
  already_synced?: boolean;
  source?: 'google_places_api' | 'google_maps_curated' | 'google_maps_link' | 'osm' | 'overpass_poi';
}
