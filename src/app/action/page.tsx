import type { Metadata } from 'next';
import PageBackground from '@/components/PageBackground';
import AITimeline from '@/components/timeline/AITimeline';
import { pageMetadata } from '@/lib/seo';
import { getTimeline } from '@/lib/timeline';

export const metadata: Metadata = {
  ...pageMetadata('/action', '行动', 'AI产业演进时间轴：2025年1月以来中国与全球AI产业的重要事件。'),
};

// 时间轴数据文件（content/timeline/）通过 docker volume 实时挂载，
// 动态渲染保证每日更新事件后无需重建镜像即可生效（与 /news 页保持一致）
export const dynamic = 'force-dynamic';

export default function ActionPage() {
  const timeline = getTimeline();

  return (
    <div>
      <PageBackground />

      {/* 悬浮深色内容面板：滚动时背景静止，面板浮于背景之上 */}
      <div className="mx-auto w-full max-w-6xl px-4 py-12">
        <div className="rounded-2xl bg-zinc-950/35 px-6 py-8 shadow-xl backdrop-blur-sm sm:px-10 sm:py-10">
          <section aria-labelledby="ai-timeline-title">
            <h2 id="ai-timeline-title" className="text-lg font-bold text-white">
              AI产业演进时间轴
            </h2>
            <p className="mt-1 text-sm leading-6 text-zinc-200">
              2025年1月以来中国与全球AI产业的重要事件，涵盖公司动态、关键人物、政府政策与经济社会影响，每个工作日上午10点更新。
            </p>

            <AITimeline events={timeline.events} updatedAt={timeline.updatedAt} />
          </section>
        </div>
      </div>
    </div>
  );
}
