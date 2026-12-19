import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// 页面本身是客户端组件，无法导出 metadata，由布局提供
export const metadata: Metadata = pageMetadata(
  '/invest',
  '投资行情：股指、汇率、黄金与原油',
  '全球核心股指走势、主要货币对美元汇率，以及黄金与原油行情的每日跟踪看板。',
);

export default function InvestLayout({ children }: { children: React.ReactNode }) {
  return children;
}
