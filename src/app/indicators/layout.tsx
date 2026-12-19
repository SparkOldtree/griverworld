import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// 页面本身是客户端组件，无法导出 metadata，由布局提供
export const metadata: Metadata = pageMetadata(
  '/indicators',
  '宏观指标：中美经济数据看板',
  '中国与美国宏观指标走势与对比：GDP、工业增加值、CPI、PPI、PMI、社融等经济数据的可视化看板。',
);

export default function IndicatorsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
