import type { MetadataRoute } from 'next';
import { getAllArticles } from '@/lib/articles';
import { getAllNews } from '@/lib/news';
import { SITE_URL } from '@/lib/seo';
import { getAllVideos } from '@/lib/videos';

// 内容文件通过 docker volume 挂载、持续新增；每小时重新生成一次即可，
// 避免爬虫每次请求都重新解析全部内容文件
export const revalidate = 3600;

const SECTIONS = ['', '/blog', '/news', '/videos', '/indicators', '/invest', '/basics'];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...SECTIONS.map((path) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: 'daily' as const,
      priority: path === '' ? 1 : 0.8,
    })),
    ...getAllArticles().map((article) => ({
      url: `${SITE_URL}/blog/${article.slug}`,
      lastModified: article.frontmatter.date,
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    })),
    ...getAllVideos().map((video) => ({
      url: `${SITE_URL}/videos/${video.slug}`,
      lastModified: video.frontmatter.date,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...getAllNews().map((item) => ({
      url: `${SITE_URL}/news/${item.slug}`,
      lastModified: item.frontmatter.date,
      changeFrequency: 'daily' as const,
      priority: 0.5,
    })),
  ];
}
