import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// 本页目前只有一句口号，没有可被收录的内容，因此设为不收录；充实内容后可移除 robots 配置
export const metadata: Metadata = {
  ...pageMetadata('/action', '行动', '老树之见的行动倡议：不要多想，先做起来。'),
  robots: { index: false, follow: true },
};

export default function ActionPage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4">
      <p className="text-center text-2xl font-semibold tracking-wide text-zinc-900 dark:text-zinc-100 sm:text-3xl">
        不要多想，先做起来~~~
      </p>
    </main>
  );
}
