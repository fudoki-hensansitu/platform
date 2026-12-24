export type Usage = { limit: number; resetAt: string; days: { date: string; rest: number; mcp: number }[] };

export type UsageRpc = { get(userId: string): Promise<unknown> };

const TIMEOUT_MS = 5_000;
const RESET_AT = /^\d{4}-\d{2}-\d{2}T\d{2}:00:00(\.0+)?\+09:00$/;
const FIRST_DATE = /^\d{4}-(0[1-9]|1[0-2])-01$/;

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

function parseDays(value: unknown): Usage['days'] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 31) return null;
  const first: unknown = value[0]?.date;
  if (typeof first !== 'string' || !FIRST_DATE.test(first)) return null;
  const days: Usage['days'] = [];
  for (const [i, day] of value.entries()) {
    const date = `${first.slice(0, 8)}${String(i + 1).padStart(2, '0')}`;
    if (day?.date !== date || !isCount(day.rest) || !isCount(day.mcp)) return null;
    days.push({ date, rest: day.rest, mcp: day.mcp });
  }
  return days;
}

export function parseUsage(value: unknown): Usage | null {
  if (typeof value !== 'object' || value === null || !('limit' in value) || !('resetAt' in value) || !('days' in value)) return null;
  const { limit, resetAt } = value;
  const days = parseDays(value.days);
  if (!isCount(limit) || typeof resetAt !== 'string' || !RESET_AT.test(resetAt) || Number.isNaN(Date.parse(resetAt)) || !days) return null;
  return { limit, resetAt, days };
}

export async function readUsage(service: UsageRpc, userId: string): Promise<Usage | null> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const expired = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  try {
    const usage = parseUsage(await Promise.race([service.get(userId), expired]));
    if (!usage) console.error('usage has an unexpected shape');
    return usage;
  } catch (e) {
    console.error('usage read failed', e instanceof Error ? e.name : typeof e);
    return null;
  }
}

export function summarize({ limit, days }: Usage) {
  const api = days.reduce((sum, day) => sum + day.rest, 0);
  const mcp = days.reduce((sum, day) => sum + day.mcp, 0);
  return { api, mcp, used: api + mcp, left: Math.max(0, limit - api - mcp) };
}
