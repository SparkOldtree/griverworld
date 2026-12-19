import type { Metadata } from 'next';
import Link from 'next/link';
import PageBackground from '@/components/PageBackground';
import { getAllArticles } from '@/lib/articles';
import { pageMetadata } from '@/lib/seo';

const BLOG_METADATA = pageMetadata(
  '/blog',
  '原创文章：数据产品、AI 与商业分析',
  '老树之见（胡晨川）的原创文章：数据产品、AI、商业分析与职场的思考与观察。',
);

interface PageProps {
  searchParams: Promise<{ tag?: string | string[] }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { tag } = await searchParams;
  if (typeof tag === 'string' && tag) {
    // 标签筛选页是 /blog 的子集，不重复收录
    return {
      ...BLOG_METADATA,
      title: `标签：${tag}`,
      robots: { index: false, follow: true },
    };
  }
  return BLOG_METADATA;
}

// 内容文件（content/articles/）通过 docker volume 实时挂载，
// 动态渲染保证新增文章无需重建镜像即可出现在列表页（与 /news 页保持一致）
export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ tag?: string | string[] }>;
}

export default async function BlogPage({ searchParams }: PageProps) {
  const { tag } = await searchParams;
  const currentTag = typeof tag === 'string' ? tag : '';

  const articles = getAllArticles();
  const allTags = Array.from(
    new Set(articles.flatMap((article) => article.frontmatter.tags ?? [])),
  ).sort();

  const filteredArticles = currentTag
    ? articles.filter((article) => article.frontmatter.tags?.includes(currentTag))
    : articles;

  return (
    <div>
      <PageBackground />

      {/* 悬浮深色内容面板：滚动时背景静止，面板浮于背景之上 */}
      <div className="mx-auto w-full max-w-[57.6rem] px-4 py-16">
        <div className="rounded-2xl bg-zinc-950/35 px-6 py-8 shadow-xl backdrop-blur-sm sm:px-10 sm:py-10">
          <h1 className="mb-8 text-xl font-bold text-white">文章</h1>

          {/* 标签筛选：点击即跳转到 /blog?tag=xxx，由服务端过滤 */}
          {allTags.length > 0 && (
            <div className="mb-8 flex flex-wrap gap-2">
              <Link
                href="/blog"
                scroll={false}
                className={`rounded-full px-3 py-1 text-sm transition-colors ${
                  !currentTag
                    ? 'bg-white text-zinc-900'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                全部
              </Link>
              {allTags.map((tagItem) => (
                <Link
                  key={tagItem}
                  href={`/blog?tag=${encodeURIComponent(tagItem)}`}
                  scroll={false}
                  className={`rounded-full px-3 py-1 text-sm transition-colors ${
                    currentTag === tagItem
                      ? 'bg-white text-zinc-900'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {tagItem}
                </Link>
              ))}
            </div>
          )}

          {/* 文章列表 */}
          {filteredArticles.length === 0 ? (
            <p className="text-white">
              {currentTag ? `没有找到标签为「${currentTag}」的文章。` : '暂无文章。'}
            </p>
          ) : (
            <div className="space-y-10">
              {filteredArticles.map((article) => (
                <article key={article.slug} className="group">
                  <Link href={`/blog/${article.slug}`}>
                    <h2 className="mb-1 text-base font-semibold text-white transition-opacity group-hover:opacity-75">
                      {article.frontmatter.title}
                    </h2>
                    <p className="mb-2 text-sm text-white">
                      {article.frontmatter.date}
                      {article.frontmatter.category && (
                        <span className="ml-3">{article.frontmatter.category}</span>
                      )}
                    </p>
                    {article.frontmatter.summary && (
                      <p className="text-sm leading-relaxed text-white">
                        {article.frontmatter.summary}
                      </p>
                    )}
                  </Link>
                  {article.frontmatter.tags && article.frontmatter.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {article.frontmatter.tags.map((tagItem) => (
                        <Link
                          key={tagItem}
                          href={`/blog?tag=${encodeURIComponent(tagItem)}`}
                          scroll={false}
                          className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs text-white transition-colors hover:bg-white/25"
                        >
                          {tagItem}
                        </Link>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
