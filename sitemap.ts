import { MetadataRoute } from 'next';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: '/', lastModified: new Date() },
    { url: '/login', lastModified: new Date() },
    { url: '/registro', lastModified: new Date() },
  ];
}
