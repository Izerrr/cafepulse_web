import type { MetadataRoute } from 'next';

const isNonProduction = Boolean(
  process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production'
);

export default function robots(): MetadataRoute.Robots {
  if (isNonProduction) {
    return {
      rules: [
        {
          userAgent: '*',
          disallow: '/',
        },
      ],
    };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/admin/'],
      },
    ],
    sitemap: 'https://cafepulse.izerworks.my.id/sitemap.xml',
  };
}
