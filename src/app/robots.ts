import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // /api/ 返回页面内容的 JSON 版本（与页面重复），/analytics 是访问统计后台
        disallow: ['/api/', '/analytics'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
