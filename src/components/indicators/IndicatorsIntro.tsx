import { INDICATOR_META, REGIONS } from '@/lib/indicators/meta';

// 本页图表依赖浏览器脚本加载；"指标一览"由服务端直接输出，
// 让不执行脚本的搜索引擎和读屏工具也能读到本页包含哪些指标
export default function IndicatorsIntro() {
  return (
    <section className="mb-8 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="mb-2 text-sm font-semibold">指标一览</h2>
      {REGIONS.map((region) => {
        const names = INDICATOR_META.filter(
          (m) => m.region === region.code && m.status === 'active',
        ).map((m) => m.name);

        return (
          <p key={region.code} className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            <span className="font-medium text-zinc-900 dark:text-zinc-100">{region.name}：</span>
            {names.join('、')}。
          </p>
        );
      })}
      <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-500">
        每项指标卡片展示最新值与历史走势，数值在页面加载后自动填入。
      </p>
    </section>
  );
}
