import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata('/action', '行动', '老树之见的行动倡议：不要多想，先做起来。');

export default function ActionPage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4">
      <p className="text-center text-2xl font-semibold tracking-wide text-zinc-900 dark:text-zinc-100 sm:text-3xl">
        不要多想，先做起来~~~
      </p>
    </main>
  );
}
