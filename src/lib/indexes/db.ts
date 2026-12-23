// 全球股票指数日度行情数据访问层（data/indexes.db）
// 与宏观指标库（indicators.db）分离：指数为日频大表，独立库便于维护
// 兼容本地与服务器两种运行环境，环境变量 INDEXES_DB_PATH 可覆盖数据库路径

import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const DEFAULT_DB_PATH =
  process.env.INDEXES_DB_PATH ?? (process.env.NODE_ENV === 'production'
    ? '/app/data/indexes.db'
    : './data/indexes.db');

let db: DatabaseSync | null = null;
let initError: string | null = null;

function resolveDbPath(): string {
  return process.env.INDEXES_DB_PATH ?? DEFAULT_DB_PATH;
}

function getDb(): DatabaseSync | null {
  if (db) return db;
  const path = resolveDbPath();
  try {
    const dir = dirname(path);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    db = new DatabaseSync(path);
    db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS index_series (
        code       TEXT NOT NULL,
        trade_date TEXT NOT NULL,
        close      REAL,
        PRIMARY KEY (code, trade_date)
      );
      CREATE INDEX IF NOT EXISTS idx_index_series_code_date
        ON index_series (code, trade_date);
      CREATE TABLE IF NOT EXISTS index_latest (
        code       TEXT PRIMARY KEY,
        close      REAL,
        prev_close REAL,
        change_pct REAL,
        trade_date TEXT,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS index_fetch_log (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        run_at     TEXT NOT NULL DEFAULT (datetime('now')),
        code       TEXT,
        status     TEXT,
        detail     TEXT
      );
    `);
  } catch (e) {
    initError = e instanceof Error ? e.message : String(e);
    return null;
  }
  return db;
}

/** 返回数据库初始化错误（供 API 返回友好提示） */
export function getIndexDbInitError(): string | null {
  getDb();
  return initError;
}

/**
 * 单次采集事务：按主键 UPSERT 写入近 3 年日线，并从库中最新两根重算 latest。
 * 说明：早期实现为 DELETE 该码全部旧数据后重写，若 CNBC 6M 历史 CDN 滞后，
 * 昨日由实时兜底写入的当日记录会被删除，导致序列缺根、change_pct 用错基准放大。
 * 改为 UPSERT 后历史记录只会被同日的真实收盘修正，不会被清空。
 */
export function upsertIndexSeries(
  code: string,
  rows: { trade_date: string; close: number }[],
  latest: { close: number; prev_close: number | null; change_pct: number | null; trade_date: string },
): { inserted: number; latestTradeDate: string | null } {
  const d = getDb();
  if (!d) return { inserted: 0, latestTradeDate: null };
  try {
    d.exec('BEGIN');
    const ins = d.prepare(
      `INSERT INTO index_series (code, trade_date, close) VALUES (?, ?, ?)
       ON CONFLICT (code, trade_date) DO UPDATE SET close = excluded.close`,
    );
    for (const r of rows) ins.run(code, r.trade_date, r.close);

    // 以库中实际最新两根为准计算涨跌，避免历史滞后时 latest 回退或基准错位
    const top = d
      .prepare(
        'SELECT trade_date, close FROM index_series WHERE code = ? ORDER BY trade_date DESC LIMIT 2',
      )
      .all(code) as { trade_date: string; close: number }[];
    const lastRow = top[0] ?? { trade_date: latest.trade_date, close: latest.close };
    const prevRow = top[1] ?? null;
    const prevClose = prevRow ? prevRow.close : latest.prev_close;
    const changePct =
      prevClose != null && prevClose !== 0 && top.length >= 2
        ? Number((((lastRow.close - prevClose) / prevClose) * 100).toFixed(2))
        : latest.change_pct;

    d.prepare(
      `INSERT INTO index_latest (code, close, prev_close, change_pct, trade_date, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT (code) DO UPDATE SET
         close = excluded.close,
         prev_close = excluded.prev_close,
         change_pct = excluded.change_pct,
         trade_date = excluded.trade_date,
         updated_at = datetime('now')
       WHERE excluded.trade_date >= index_latest.trade_date`,
    ).run(
      code,
      lastRow.close,
      prevClose,
      changePct,
      lastRow.trade_date,
    );
    d.exec('COMMIT');
    return { inserted: rows.length, latestTradeDate: lastRow.trade_date };
  } catch (e) {
    try { d.exec('ROLLBACK'); } catch { /* noop */ }
    throw e;
  }
}

/**
 * 主动将 WAL 落盘。应用进程长期持有连接时会阻止自动 checkpoint，
 * WAL 持续增长；此时若容器重启，未落盘的当日写入可能丢失。
 * 采集脚本结束时调用一次即可（被读事务占用时静默跳过）。
 */
export function checkpointIndexDb(): void {
  const d = getDb();
  if (!d) return;
  try {
    d.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  } catch {
    /* 读事务占用时忽略，下次采集再落盘 */
  }
}

/** 记录采集日志 */
export function logIndexFetch(code: string, status: 'ok' | 'error', detail: string): void {
  const d = getDb();
  if (!d) return;
  try {
    d.prepare(
      'INSERT INTO index_fetch_log (run_at, code, status, detail) VALUES (datetime(\'now\'), ?, ?, ?)',
    ).run(code, status, detail);
  } catch { /* noop */ }
}

export interface IndexSeriesRow {
  code: string;
  trade_date: string;
  close: number | null;
}

/** 读取全部指数近 3 年日线（按 code、trade_date 排序） */
export function getIndexSeriesAll(): IndexSeriesRow[] {
  const d = getDb();
  if (!d) return [];
  try {
    return d
      .prepare('SELECT code, trade_date, close FROM index_series ORDER BY code, trade_date')
      .all() as unknown as IndexSeriesRow[];
  } catch {
    return [];
  }
}

export interface IndexLatestRow {
  code: string;
  close: number | null;
  prev_close: number | null;
  change_pct: number | null;
  trade_date: string | null;
  updated_at: string | null;
}

/** 读取全部指数最新读数 */
export function getIndexLatestAll(): IndexLatestRow[] {
  const d = getDb();
  if (!d) return [];
  try {
    return d
      .prepare(
        `SELECT code, close, prev_close, change_pct, trade_date, updated_at
         FROM index_latest`,
      )
      .all() as unknown as IndexLatestRow[];
  } catch {
    return [];
  }
}
