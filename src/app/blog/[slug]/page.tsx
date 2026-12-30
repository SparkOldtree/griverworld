import { notFound } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Comments from '@/components/Comments';
import { getAllArticles, getArticleBySlug } from '@/lib/articles';
import { getPageViews } from '@/lib/analytics';
import { descriptionOf, SITE_URL } from '@/lib/seo';
import type { Metadata } from 'next';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) return {};

  const title = article.frontmatter.title;
  const description = descriptionOf(article.frontmatter.summary, article.content);
  const url = `${SITE_URL}/blog/${slug}`;

  return {
    title,
    description,
    keywords: article.frontmatter.tags,
    authors: [{ name: article.frontmatter.author || '老树之见' }],
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      type: 'article',
      title,
      description,
      url,
      siteName: '老树之见',
      locale: 'zh_CN',
      publishedTime: article.frontmatter.date,
      authors: [article.frontmatter.author || '老树之见'],
      tags: article.frontmatter.tags,
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const views = await getPageViews(`/blog/${slug}`);
  const url = `${SITE_URL}/blog/${slug}`;
  const description = descriptionOf(article.frontmatter.summary, article.content);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.frontmatter.title,
    description,
    datePublished: article.frontmatter.date,
    dateModified: article.frontmatter.date,
    inLanguage: 'zh-CN',
    mainEntityOfPage: url,
    url,
    keywords: article.frontmatter.tags?.join(', '),
    articleSection: article.frontmatter.category,
    author: {
      '@type': 'Person',
      name: article.frontmatter.author || '老树之见',
      url: `${SITE_URL}/about`,
    },
    publisher: {
      '@type': 'Organization',
      name: '老树之见',
      url: SITE_URL,
    },
  };

  const relatedArticles = getAllArticles()
    .filter((item) => item.slug !== slug)
    .map((item) => ({
      item,
      sharedTags: (item.frontmatter.tags || []).filter((tag) =>
        article.frontmatter.tags?.includes(tag)
      ).length,
    }))
    .sort(
      (a, b) =>
        b.sharedTags - a.sharedTags ||
        b.item.frontmatter.date.localeCompare(a.item.frontmatter.date)
    )
    .slice(0, 3)
    .map(({ item }) => item);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16">
      {/* 结构化数据：帮助搜索引擎与 AI 引擎理解文章作者、时间和主题 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />

      {/* 返回链接 */}
      <Link
        href="/blog"
        className="mb-8 inline-flex items-center text-sm text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mr-1"
        >
          <path d="M19 12H5" />
          <path d="M12 19l-7-7 7-7" />
        </svg>
        返回文章列表
      </Link>

      {/* 文章头 */}
      <header className="mb-10">
        <h1 className="mb-4 text-xl font-bold leading-tight">
          {article.frontmatter.title}
        </h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-500 dark:text-zinc-400">
          <time dateTime={article.frontmatter.date}>
            {article.frontmatter.date}
          </time>
          <span>·</span>
          <span>{views} 次阅读</span>
          {article.frontmatter.category && (
            <>
              <span>·</span>
              <span>{article.frontmatter.category}</span>
            </>
          )}
        </div>
        {article.frontmatter.tags && article.frontmatter.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {article.frontmatter.tags.map((tag) => (
              <Link
                key={tag}
                href={`/blog?tag=${encodeURIComponent(tag)}`}
                className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-600 transition-colors hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700"
              >
                {tag}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* 文章内容 */}
      <article className="prose prose-zinc max-w-none dark:prose-invert prose-headings:font-semibold prose-a:text-zinc-900 prose-a:underline prose-a:decoration-zinc-400 hover:prose-a:decoration-zinc-600 prose-img:rounded-lg dark:prose-a:text-zinc-100">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {article.content}
        </ReactMarkdown>
      </article>

      {/* 相关阅读：站内内链，传递权重并延长阅读路径 */}
      {relatedArticles.length > 0 && (
        <section className="mt-12" aria-label="相关阅读">
          <h2 className="mb-4 text-lg font-semibold">相关阅读</h2>
          <ul className="space-y-3">
            {relatedArticles.map((item) => (
              <li key={item.slug}>
                <Link
                  href={`/blog/${item.slug}`}
                  className="text-sm text-zinc-700 underline decoration-zinc-300 underline-offset-4 transition-colors hover:text-zinc-900 hover:decoration-zinc-600 dark:text-zinc-300 dark:decoration-zinc-700 dark:hover:text-zinc-100"
                >
                  {item.frontmatter.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 评论 */}
      <hr className="my-12 border-zinc-200 dark:border-zinc-800" />
      <Comments slug={article.slug} />
    </div>
  );
}
