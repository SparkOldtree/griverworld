import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import Header from "@/components/header";
import { SITE_URL } from "@/lib/seo";
import "./globals.css";

// 站点级默认元数据。canonical 不在这里设置：写在布局里会被全站页面继承
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "老树（胡晨川）：数据产品、AI与商业观察",
    template: "%s | 老树之见",
  },
  description:
    "胡晨川（公众号：老树之见）的个人网站：数据产品、AI 与商业分析的原创思考，以及每日 AI 资讯与行业访谈视频。努力让更多善良的企业用好数据。",
  // 搜索引擎站长平台的站点所有权验证标记（删除后对应平台会失去验证）
  verification: {
    other: {
      "baidu-site-verification": "codeva-LGMxWtwQUg",
      "sogou_site_verification": "PU0u4dEXdA",
      "msvalidate.01": "6E915533EB96CAD4DF5CE77FDCB07F1A",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-100">
        <ThemeProvider>
          <Header />
          <main className="flex flex-1 flex-col">{children}</main>
          <footer className="border-t border-zinc-200 py-6 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            <div className="mx-auto max-w-3xl space-y-2 px-4">
              <p>&copy; {new Date().getFullYear()} GriverWorld. All rights reserved.</p>

              {/* 备案信息（合规展示：文字 + 官方查询链接） */}
              <div className="flex flex-col items-center gap-1">
                <a
                  href="https://beian.miit.gov.cn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-zinc-900 hover:underline dark:hover:text-zinc-100"
                >
                  沪ICP备2026034131号-1
                </a>
                <a
                  href="https://www.beian.gov.cn/portal/registerSystemInfo?recordcode=31011202023034"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-zinc-900 hover:underline dark:hover:text-zinc-100"
                >
                  沪公网安备31011202023034号
                </a>
              </div>
            </div>
          </footer>
        </ThemeProvider>

        {/* Umami 访问统计埋点（自托管，无 cookie，仅在有配置时启用） */}
        {process.env.UMAMI_WEBSITE_ID && (
          <script
            async
            src="/analytics/script.js"
            data-website-id={process.env.UMAMI_WEBSITE_ID}
            data-domains="griver.world,www.griver.world"
          />
        )}
      </body>
    </html>
  );
}
