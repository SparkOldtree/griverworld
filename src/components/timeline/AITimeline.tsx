'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { TimelineCategory, TimelineEvent, TimelineSide } from '@/lib/timeline';

interface Placed {
  ev: TimelineEvent;
  /** 方框左上角与尺寸 */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 事件在时间轴上的实际位置 */
  nodeY: number;
}

interface MonthBlock {
  key: string;
  top: number;
  height: number;
  padTop: number;
  /** 该月是否为一个年份区段的起始（倒序排列下即该年最新的一个月） */
  yearStart: boolean;
  placed: Placed[];
}

interface Layout {
  months: MonthBlock[];
  axisX: number;
  totalHeight: number;
}

const CATEGORY_META: { key: TimelineCategory; label: string; color: string; chip: string }[] = [
  { key: 'company', label: '公司', color: '#2563eb', chip: 'bg-blue-50 text-blue-700 ring-blue-200' },
  { key: 'people', label: '人物', color: '#b45309', chip: 'bg-amber-50 text-amber-700 ring-amber-200' },
  { key: 'policy', label: '政策', color: '#059669', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  { key: 'society', label: '经济/社会', color: '#7c3aed', chip: 'bg-violet-50 text-violet-700 ring-violet-200' },
];

const SIDE_META: Record<TimelineSide, { label: string; color: string }> = {
  cn: { label: '中国', color: '#e11d48' },
  intl: { label: '海外', color: '#4f46e5' },
};

const SIDE_ORDER: TimelineSide[] = ['cn', 'intl'];

/** 时间轴与方框之间的水平间距 */
const AXIS_GAP = 28;
/** 同侧相邻方框的垂直间距 */
const CARD_GAP = 10;
/** 月份区块上下留白（上方放月份标签） */
const MONTH_PAD_TOP = 46;
const MONTH_PAD_BOTTOM = 22;
/** 年份区段起始的月份，上方多留空间放年份标签 */
const YEAR_PAD_TOP = 86;
const MONTH_GAP = 26;
/** 方框最大宽度 */
const MAX_CARD_WIDTH = 390;
/** 低于该宽度时切换为单栏布局（时间轴靠左，方框全部在右侧） */
const DUAL_MIN_WIDTH = 680;
const COMPACT_AXIS_X = 46;
/** 实测高度之前的估算值 */
const EST_HEIGHT_DUAL = 78;
const EST_HEIGHT_COMPACT = 104;

/**
 * 布局：按月分块、倒序排列。每月内的事件按时间顺序等间距排布，
 * 不按日期长短映射位置，没有事件的日期不占时间轴长度。
 */
function computeLayout(
  events: TimelineEvent[],
  width: number,
  heights: Record<string, number>,
  compact: boolean,
): Layout {
  const axisX = compact ? COMPACT_AXIS_X : width / 2;
  const cardWidth = compact ? width - axisX - AXIS_GAP : Math.min(MAX_CARD_WIDTH, axisX - AXIS_GAP);
  if (cardWidth < 100) {
    return { months: [], axisX, totalHeight: 0 };
  }

  const cardX = (side: TimelineSide) =>
    compact || side === 'intl' ? axisX + AXIS_GAP : axisX - AXIS_GAP - cardWidth;
  const heightOf = (ev: TimelineEvent) =>
    heights[ev.id] ?? (compact ? EST_HEIGHT_COMPACT : EST_HEIGHT_DUAL);

  const groups = new Map<string, TimelineEvent[]>();
  for (const ev of events) {
    const key = ev.date.slice(0, 7);
    const bucket = groups.get(key);
    if (bucket) {
      bucket.push(ev);
    } else {
      groups.set(key, [ev]);
    }
  }
  const keys = [...groups.keys()].sort((a, b) => b.localeCompare(a));

  const months: MonthBlock[] = [];
  let top = 0;

  keys.forEach((key, index) => {
    const list = groups.get(key) ?? [];
    const yearStart = index === 0 || keys[index - 1].slice(0, 4) !== key.slice(0, 4);
    const padTop = yearStart ? YEAR_PAD_TOP : MONTH_PAD_TOP;

    // 单栏下全部事件为一组；双栏下左右两侧各为一组，各自在当月内等间距排布
    const lanes: TimelineEvent[][] = compact
      ? [list]
      : SIDE_ORDER.map((side) => list.filter((ev) => ev.side === side));
    const stackHeight = (seq: TimelineEvent[]) =>
      seq.reduce((sum, ev) => sum + heightOf(ev) + CARD_GAP, -CARD_GAP);
    const innerHeight = Math.max(0, ...lanes.map(stackHeight));

    // 不按日期长短拉伸，没有事件的日期不占时间轴长度；
    // 事件较少的一侧把多余高度平分到相邻方框之间，保持该侧间距均匀
    const placed: Placed[] = [];
    for (const seq of lanes) {
      const spare = innerHeight - stackHeight(seq);
      let y = top + padTop + (seq.length > 1 ? 0 : spare / 2);
      seq.forEach((ev, i) => {
        const h = heightOf(ev);
        placed.push({ ev, x: cardX(ev.side), y, w: cardWidth, h, nodeY: y + h / 2 });
        if (i < seq.length - 1) y += h + CARD_GAP + spare / (seq.length - 1);
      });
    }

    const height = padTop + innerHeight + MONTH_PAD_BOTTOM;

    months.push({ key, top, height, padTop, yearStart, placed });
    top += height + MONTH_GAP;
  });

  return { months, axisX, totalHeight: months.length ? top - MONTH_GAP : 0 };
}

function formatDay(date: string) {
  return `${Number(date.slice(5, 7))}月${Number(date.slice(8, 10))}日`;
}

export default function AITimeline({
  events,
  updatedAt,
}: {
  events: TimelineEvent[];
  updatedAt: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardNodes = useRef(new Map<string, HTMLDivElement>());
  const [width, setWidth] = useState(0);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [active, setActive] = useState<Record<TimelineCategory, boolean>>({
    company: true,
    people: true,
    policy: true,
    society: true,
  });

  const compact = width > 0 && width < DUAL_MIN_WIDTH;
  const visible = useMemo(() => events.filter((ev) => active[ev.category]), [events, active]);
  const layout = useMemo(
    () => computeLayout(visible, width, heights, compact),
    [visible, width, heights, compact],
  );

  // 容器宽度决定单双栏与方框宽度
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setWidth(Math.floor(el.clientWidth));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 方框高度取决于文字换行，渲染后实测并回填；只有数值变化才触发重排
  useLayoutEffect(() => {
    let changed = false;
    const next: Record<string, number> = {};
    for (const month of layout.months) {
      for (const p of month.placed) {
        const node = cardNodes.current.get(p.ev.id);
        if (!node) continue;
        const h = node.offsetHeight;
        next[p.ev.id] = h;
        if (heights[p.ev.id] !== h) changed = true;
      }
    }
    if (changed) setHeights(next);
  });

  const registerCard = useCallback(
    (id: string) => (node: HTMLDivElement | null) => {
      if (node) {
        cardNodes.current.set(id, node);
      } else {
        cardNodes.current.delete(id);
      }
    },
    [],
  );

  const toggleCategory = (key: TimelineCategory) =>
    setActive((prev) => ({ ...prev, [key]: !prev[key] }));

  const jumpTo = (key: string) => {
    document.getElementById(`tl-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const backToLatest = () => {
    containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /** 跳转导航：按年份分组的有事件的月份 */
  const yearGroups = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const month of layout.months) {
      const year = month.key.slice(0, 4);
      const list = map.get(year);
      const label = month.key.slice(5, 7);
      if (list) {
        list.push(label);
      } else {
        map.set(year, [label]);
      }
    }
    return [...map.entries()];
  }, [layout]);

  const countCn = visible.filter((ev) => ev.side === 'cn').length;

  return (
    <div className="mt-6">
      {/* 筛选与跳转：吸顶，滚动时始终可用 */}
      <div className="sticky top-[53px] z-20 -mx-3 rounded-xl bg-zinc-950/80 px-3 py-2 backdrop-blur-md">
        <div className={`flex items-center gap-2 ${compact ? 'overflow-x-auto [scrollbar-width:none]' : 'flex-wrap'}`}>
          <span className="shrink-0 text-xs text-zinc-300">筛选</span>
          {CATEGORY_META.map((meta) => {
            const on = active[meta.key];
            return (
              <button
                key={meta.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggleCategory(meta.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  on
                    ? 'bg-white text-zinc-900'
                    : 'bg-white/10 text-zinc-400 hover:bg-white/20 hover:text-white'
                }`}
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: on ? meta.color : '#a1a1aa' }}
                />
                {meta.label}
              </button>
            );
          })}
          <span className="ml-auto shrink-0 text-xs tabular-nums text-zinc-300">
            共 {visible.length} 条 · 中国 {countCn} · 海外 {visible.length - countCn}
          </span>
          <button
            type="button"
            onClick={backToLatest}
            className={`shrink-0 rounded-md px-2 py-0.5 text-xs text-zinc-300 transition-colors hover:bg-white/15 hover:text-white ${
              compact ? 'order-first' : 'ml-auto'
            }`}
          >
            回到最新
          </button>
        </div>

        {/* 窄屏下月份较多，改为单行横向滑动，避免工具栏占用过多屏幕 */}
        <div
          className={`mt-2 flex items-center gap-x-3 ${
            compact ? 'overflow-x-auto [scrollbar-width:none]' : 'flex-wrap gap-y-1.5'
          }`}
        >
          <span className="shrink-0 text-xs text-zinc-300">跳转</span>
          {yearGroups.map(([year, months]) => (
            <span
              key={year}
              className={`inline-flex items-center gap-1 ${compact ? 'shrink-0' : 'flex-wrap'}`}
            >
              <span className="mr-0.5 text-xs font-semibold text-white">{year}年</span>
              {months.map((month) => (
                <button
                  key={month}
                  type="button"
                  onClick={() => jumpTo(`${year}-${month}`)}
                  className="rounded-md px-1.5 py-0.5 text-xs tabular-nums text-zinc-300 transition-colors hover:bg-white/15 hover:text-white"
                >
                  {Number(month)}月
                </button>
              ))}
            </span>
          ))}
        </div>
      </div>

      <p className="mt-3 text-xs leading-5 text-zinc-200">
        时间轴倒序排列，最新事件在最上方，按月分段，每月内的事件等间距排列。左侧为中国，右侧为美国、欧洲及其他国家，
        箭头指向事件在时间轴上的位置。窄屏下改为单栏，方框上标注所属地区。
        <span className="ml-2 text-zinc-300">数据更新于 {updatedAt}</span>
      </p>

      <div
        ref={containerRef}
        className="relative mt-4"
        style={{ minHeight: width > 0 ? undefined : 240, height: layout.totalHeight || undefined }}
      >
        {width === 0 || layout.months.length === 0 ? (
          <p className="py-16 text-center text-sm text-zinc-200">
            {layout.months.length === 0 && width > 0 ? '当前筛选条件下暂无事件' : '时间轴加载中…'}
          </p>
        ) : (
          <>
            {/* 居中的主轴线 */}
            <div
              className="absolute top-0 w-0.5 bg-white/70"
              style={{ left: layout.axisX - 1, height: layout.totalHeight }}
            />

            {layout.months.map((month) => {
              const markerId = (side: TimelineSide) => `tl-arrow-${month.key}-${side}`;
              const [year, mm] = month.key.split('-');
              return (
                <div
                  key={month.key}
                  id={`tl-${month.key}`}
                  className="absolute left-0"
                  style={{ top: month.top, width, height: month.height, scrollMarginTop: 170 }}
                >
                  {/* 年份分隔线与标签 */}
                  {month.yearStart && (
                    <>
                      <div className="absolute left-0 right-0 top-[18px] h-px bg-white/25" />
                      <span
                        className="absolute -translate-x-1/2 whitespace-nowrap rounded-full bg-zinc-900 px-3 py-1 text-sm font-bold tracking-wide text-white ring-1 ring-white/40"
                        style={{ left: layout.axisX, top: 0 }}
                      >
                        {year} 年
                      </span>
                    </>
                  )}
                  <span
                    className="absolute -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold tabular-nums text-zinc-900 shadow-sm"
                    style={{ left: layout.axisX, top: month.yearStart ? 40 : 10 }}
                  >
                    {year}年{Number(mm)}月
                  </span>

                  {/* 箭头与节点 */}
                  <svg
                    className="absolute left-0 top-0"
                    width={width}
                    height={month.height}
                    aria-hidden
                    style={{ pointerEvents: 'none' }}
                  >
                    <defs>
                      {SIDE_ORDER.map((side) => (
                        <marker
                          key={side}
                          id={markerId(side)}
                          viewBox="0 0 8 8"
                          refX={7}
                          refY={4}
                          markerWidth={7}
                          markerHeight={7}
                          orient="auto"
                        >
                          <path d="M0,0 L8,4 L0,8 Z" fill={SIDE_META[side].color} />
                        </marker>
                      ))}
                    </defs>
                    {month.placed.map((p) => {
                      const color = SIDE_META[p.ev.side].color;
                      const onRight = p.x > layout.axisX;
                      const x0 = onRight ? p.x : p.x + p.w;
                      // 布局坐标相对整条时间轴，容器已偏移到 month.top，这里换算为容器内坐标
                      const nodeY = p.nodeY - month.top;
                      const x1 = onRight ? layout.axisX + 10 : layout.axisX - 10;
                      return (
                        <g key={p.ev.id}>
                          <path
                            d={`M${x0},${nodeY} L${x1},${nodeY}`}
                            fill="none"
                            stroke={color}
                            strokeWidth={1.25}
                            opacity={0.8}
                            markerEnd={`url(#${markerId(p.ev.side)})`}
                          />
                          <circle
                            cx={layout.axisX}
                            cy={nodeY}
                            r={4}
                            fill="#ffffff"
                            stroke={color}
                            strokeWidth={2}
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {/* 事件方框 */}
                  {month.placed.map((p) => {
                    const meta = CATEGORY_META.find((m) => m.key === p.ev.category);
                    const side = SIDE_META[p.ev.side];
                    const onRight = p.x > layout.axisX;
                    return (
                      <div
                        key={p.ev.id}
                        ref={registerCard(p.ev.id)}
                        className="absolute rounded-xl bg-white px-3 py-2 shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow-md"
                        style={{
                          left: p.x,
                          top: p.y - month.top,
                          width: p.w,
                          [onRight ? 'borderLeft' : 'borderRight']: `3px solid ${side.color}`,
                        }}
                      >
                        <div className="flex items-center gap-1.5 text-[11px] leading-4">
                          <time dateTime={p.ev.date} className="font-semibold tabular-nums text-zinc-500">
                            {formatDay(p.ev.date)}
                          </time>
                          <span
                            className={`rounded-full px-1.5 py-px font-medium ring-1 ${meta?.chip ?? ''}`}
                          >
                            {meta?.label}
                          </span>
                          {compact && (
                            <span
                              className="rounded-full px-1.5 py-px font-medium text-white"
                              style={{ backgroundColor: side.color }}
                            >
                              {side.label}
                            </span>
                          )}
                          {p.ev.source && (
                            <a
                              href={p.ev.source}
                              target={p.ev.source.startsWith('/') ? undefined : '_blank'}
                              rel={p.ev.source.startsWith('/') ? undefined : 'noopener noreferrer'}
                              className="ml-auto text-zinc-400 transition-colors hover:text-zinc-900"
                            >
                              来源
                            </a>
                          )}
                        </div>
                        <p className="mt-1 text-[13px] leading-[19px] text-zinc-900">{p.ev.text}</p>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
