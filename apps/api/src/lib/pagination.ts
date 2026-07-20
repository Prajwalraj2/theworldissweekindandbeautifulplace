/** Shared cursor-pagination helpers. */

export function getLimit(raw: unknown, def = 20, max = 50): number {
  const n = parseInt(String(raw ?? def), 10);
  if (Number.isNaN(n)) return def;
  return Math.min(Math.max(n, 1), max);
}

export function getCursor(raw: unknown): string | undefined {
  return typeof raw === 'string' && raw.length > 0 ? raw : undefined;
}

export function page<T extends { id: string }>(rows: T[], limit: number) {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  return {
    items,
    nextCursor: hasMore ? items[items.length - 1]!.id : null,
    hasMore,
  };
}
