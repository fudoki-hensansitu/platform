import { describe, expect, it } from 'bun:test';
import { parseUsage, summarize } from '../lib/usage';

const usage = {
  limit: 1000,
  resetAt: '2027-01-01T00:00:00+09:00',
  days: [
    { date: '2026-12-01', rest: 0, mcp: 0 },
    { date: '2026-12-02', rest: 200, mcp: 128 },
    { date: '2026-12-03', rest: 12, mcp: 0 },
  ],
};

describe('parseUsage', () => {
  it('契約どおりの応答は、契約にある項目だけを渡す', () => {
    expect(parseUsage({ ...usage, note: 'x' })).toEqual(usage);
  });

  it.each([
    ['応答が無い', undefined],
    ['応答が null', null],
    ['上限が無い', { ...usage, limit: undefined }],
    ['上限が負', { ...usage, limit: -1 }],
    ['上限が文字列', { ...usage, limit: '1000' }],
    ['戻る日時が日本時間でない', { ...usage, resetAt: '2026-12-31T15:00:00Z' }],
    ['戻る日時が日付として成り立たない', { ...usage, resetAt: '2027-13-01T00:00:00+09:00' }],
    ['日が1つも無い', { ...usage, days: [] }],
    ['日が1日から始まらない', { ...usage, days: usage.days.slice(1) }],
    ['途中の日が抜けている', { ...usage, days: [usage.days[0], usage.days[2]] }],
    ['日の中身が無い', { ...usage, days: [usage.days[0], null] }],
    ['回数が無い', { ...usage, days: [{ date: '2026-12-01', rest: 1 }] }],
    ['回数が NaN', { ...usage, days: [{ date: '2026-12-01', rest: Number.NaN, mcp: 0 }] }],
  ])('%s応答は読めないものとして扱う', (_name, value) => {
    expect(parseUsage(value)).toBeNull();
  });
});

describe('summarize', () => {
  it('API と MCP を日から足し、上限から引いて残りを出す', () => {
    expect(summarize(usage)).toEqual({ api: 212, mcp: 128, used: 340, left: 660 });
  });

  it('上限を超えて使っていても残りは負にしない', () => {
    expect(summarize({ ...usage, limit: 300 })).toEqual({ api: 212, mcp: 128, used: 340, left: 0 });
  });
});
