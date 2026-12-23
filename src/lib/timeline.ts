import { cache } from 'react';
import fs from 'fs';
import path from 'path';

/** 事件所属侧：cn = 时间轴左侧（中国），intl = 时间轴右侧（美国、欧洲及其他国家） */
export type TimelineSide = 'cn' | 'intl';

/** 事件类型：公司 / 人物 / 政策 / 经济社会 */
export type TimelineCategory = 'company' | 'people' | 'policy' | 'society';

export interface TimelineEvent {
  id: string;
  /** 发生日期，YYYY-MM-DD */
  date: string;
  side: TimelineSide;
  category: TimelineCategory;
  /** 事件表述，不超过 50 个字 */
  text: string;
  /** 来源链接：站外为完整 URL，站内资讯为以 / 开头的路径 */
  source?: string;
}

export interface TimelineData {
  /** 数据最近更新日期，YYYY-MM-DD */
  updatedAt: string;
  events: TimelineEvent[];
}

const TIMELINE_FILE = path.join(process.cwd(), 'content/timeline/ai-timeline.json');

const SIDES: TimelineSide[] = ['cn', 'intl'];
const CATEGORIES: TimelineCategory[] = ['company', 'people', 'policy', 'society'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 时间轴数据为纯人工/任务维护的结构化文件，这里做最小限度的字段校验，坏条目直接丢弃 */
function normalize(raw: unknown): TimelineData {
  const empty: TimelineData = { updatedAt: '', events: [] };
  if (!raw || typeof raw !== 'object') return empty;

  const data = raw as { updatedAt?: unknown; events?: unknown };
  const list = Array.isArray(data.events) ? data.events : [];

  const events = list
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .filter(
      (item) =>
        typeof item.date === 'string' &&
        DATE_RE.test(item.date) &&
        SIDES.includes(item.side as TimelineSide) &&
        CATEGORIES.includes(item.category as TimelineCategory) &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0,
    )
    .map((item, index) => ({
      id: `${item.date as string}-${index}`,
      date: item.date as string,
      side: item.side as TimelineSide,
      category: item.category as TimelineCategory,
      text: (item.text as string).trim(),
      ...(typeof item.source === 'string' && item.source ? { source: item.source } : {}),
    }))
    // 倒序：最近的事件排在最前
    .sort((a, b) => b.date.localeCompare(a.date));

  return {
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
    events,
  };
}

/**
 * 读取时间轴数据。content/timeline 通过 docker volume 实时挂载，
 * 配合页面 force-dynamic，新增事件无需重建镜像即可上线。
 */
export const getTimeline = cache((): TimelineData => {
  if (!fs.existsSync(TIMELINE_FILE)) {
    return { updatedAt: '', events: [] };
  }

  try {
    return normalize(JSON.parse(fs.readFileSync(TIMELINE_FILE, 'utf8')));
  } catch {
    return { updatedAt: '', events: [] };
  }
});
