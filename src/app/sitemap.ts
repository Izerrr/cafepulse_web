import type { MetadataRoute } from 'next';

const BASE_URL = 'https://cafepulse.izerworks.my.id';
const PRIMARY_API =
  process.env.NEXT_PUBLIC_API_URL || 'https://api.cafepulse.izerworks.my.id';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = [
    { url: BASE_URL, changeFrequency: 'daily', priority: 1.0 },
    { url: `${BASE_URL}/developers`, changeFrequency: 'monthly', priority: 0.4 },
  ];

  try {
    const res = await fetch(`${PRIMARY_API}/api/cafes`, { cache: 'no-store' });
    if (!res.ok) return staticEntries;
    const body = await res.json();
    const cafes: Array<{ id: number; slug?: string | null; updated_at?: string }> =
      body?.data || [];

    const cafeEntries: MetadataRoute.Sitemap = cafes.map((cafe) => ({
      url: `${BASE_URL}/cafe/${encodeURIComponent(cafe.slug || String(cafe.id))}`,
      lastModified: cafe.updated_at ? new Date(cafe.updated_at) : undefined,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    return [...staticEntries, ...cafeEntries];
  } catch {
    return staticEntries;
  }
}
