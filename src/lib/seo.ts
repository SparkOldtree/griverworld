import type { Metadata } from 'next';

export const SITE_URL = 'https://griver.world';

const MAX_DESCRIPTION_LENGTH = 120;

/** 栏目页等静态页面的元数据：独立标题、描述，以及指向自身的 canonical */
export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
  };
}

/** 详情页描述：优先用 frontmatter 的 summary，没有时截取正文纯文本 */
export function descriptionOf(summary: string | undefined, content: string): string {
  const text = (summary || '').trim();
  if (text) {
    return text.slice(0, MAX_DESCRIPTION_LENGTH);
  }

  const plain = content
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*`|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return plain.slice(0, MAX_DESCRIPTION_LENGTH);
}
