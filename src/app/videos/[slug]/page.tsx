import { notFound } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import VideoPlayer from '@/components/VideoPlayer';
import Comments from '@/components/Comments';
import PageBackground from '@/components/PageBackground';
import { getRelatedVideos, getVideoBySlug } from '@/lib/videos';
import { descriptionOf } from '@/lib/seo';
import type { Metadata } from 'next';

// 内容文件（content/videos/）通过 docker volume 实时挂载，
// 动态渲染保证新增视频无需重建镜像即可访问详情页
export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const video = getVideoBySlug(slug);
  if (!video) return {};
  return {
    title: video.frontmatter.title,
    description: descriptionOf(video.frontmatter.summary, video.content),
    alternates: { canonical: `/videos/${slug}` },
  };
}

export default async function VideoPage({ params }: PageProps) {
  const { slug } = await params;
  const video = getVideoBySlug(slug);

  if (!video) {
    notFound();
  }

  const relatedVideos = getRelatedVideos(video.slug);

  return (
    <div>
      <PageBackground />

      {/* 悬浮深色内容面板：滚动时背景静止，面板浮于背景之上（与资讯页同款）；PC 端加宽至 max-w-6xl */}
      <div className="mx-auto w-full max-w-6xl px-4 py-16">
        <div className="rounded-2xl bg-zinc-950/35 px-6 py-8 shadow-xl backdrop-blur-sm sm:px-10 sm:py-10">
          {/* 返回链接 */}
          <Link
            href="/videos"
            className="mb-8 inline-flex items-center text-sm text-zinc-300 transition-colors hover:text-white"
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
            返回视频列表
          </Link>

          {/* 视频头信息 */}
          <header className="mb-6">
            <h1 className="mb-3 text-lg font-bold leading-tight text-white">
              {video.frontmatter.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-300">
              <time dateTime={video.frontmatter.date}>
                {video.frontmatter.date}
              </time>
              {video.frontmatter.duration && (
                <>
                  <span>·</span>
                  <span>{video.frontmatter.duration}</span>
                </>
              )}
              <span>·</span>
              <span className="inline-flex items-center rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {video.frontmatter.platform === 'bilibili'
                  ? 'Bilibili'
                  : video.frontmatter.platform === 'xiaoyuzhoufm'
                    ? '小宇宙播客'
                    : 'YouTube'}
              </span>
            </div>
            {video.frontmatter.tags && video.frontmatter.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {video.frontmatter.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </header>

          {/* 视频播放器 */}
          <div className="mb-8">
            <VideoPlayer
              platform={video.frontmatter.platform}
              bvid={video.frontmatter.bvid}
              youtubeId={video.frontmatter.youtubeId}
              episodeId={video.frontmatter.episodeId}
              cover={video.frontmatter.cover}
            />
          </div>

          {/* 视频描述（Markdown 渲染） */}
          {video.content.trim() && (
            <article className="prose prose-zinc max-w-none dark:prose-invert prose-headings:font-semibold prose-a:text-zinc-900 prose-a:underline dark:prose-a:text-zinc-100">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {video.content}
              </ReactMarkdown>
            </article>
          )}

          {/* 相关视频：按共同标签选取，同时为页面提供可被搜索引擎读取的文字与站内链接 */}
          {relatedVideos.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-base font-semibold text-white">相关视频</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {relatedVideos.map((item) => (
                  <li key={item.slug}>
                    <Link
                      href={`/videos/${item.slug}`}
                      className="group block h-full rounded-xl border border-white/15 bg-white/5 p-4 transition-colors hover:bg-white/10"
                    >
                      <h3 className="text-sm font-semibold leading-snug text-white transition-opacity group-hover:opacity-75">
                        {item.frontmatter.title}
                      </h3>
                      <time
                        dateTime={item.frontmatter.date}
                        className="mt-1 block text-xs text-zinc-300"
                      >
                        {item.frontmatter.date}
                      </time>
                      {item.frontmatter.summary && (
                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-200">
                          {item.frontmatter.summary}
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 评论 */}
          <hr className="my-12 border-zinc-200 dark:border-zinc-800" />
          <Comments slug={video.slug} />
        </div>
      </div>
    </div>
  );
}
