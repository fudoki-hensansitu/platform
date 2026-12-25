import './index.css';
import type { ComponentProps } from 'react';
import { AppShell } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Title } from '@/components/ui/title';
import type { UsageReport } from '@/lib/usage/usecase';
import { cn } from '@/lib/utils';
import type { Props } from './usage.server';

const count = (n: number) => `${n.toLocaleString('ja-JP')}回`;
const month = (date: string) => `${Number(date.slice(5, 7))}月`;
const monthDay = (date: string) => `${month(date)}${Number(date.slice(8, 10))}日`;

const Card = ({ className, ...props }: ComponentProps<'section'>) => <section className={cn('rounded-2xl border p-5 tabular-nums', className)} {...props} />;

function FreeTier({ usage }: { usage: UsageReport }) {
  const left = Math.max(0, usage.limit - usage.used);
  return (
    <Card aria-labelledby="free-tier" className="grid content-start gap-3">
      <Title size="headline" as="h2" id="free-tier">
        無料枠
      </Title>
      <p className="flex items-baseline gap-1">
        残り
        <Title size="display" as="span">
          {left.toLocaleString('ja-JP')}
        </Title>
        回
      </p>
      <div>
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm text-muted-foreground">
          {month(usage.days[0].date)}
          <b className="text-xl font-semibold text-foreground">{usage.used.toLocaleString('ja-JP')}</b>/ {count(usage.limit)}
        </p>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
          <div className={cn('h-full', left ? 'bg-primary' : 'bg-(--kincha)')} style={{ width: left ? `${(usage.used / usage.limit) * 100}%` : '100%' }} />
        </div>
        <dl className="mt-2 flex gap-4 text-sm text-muted-foreground">
          {[
            { name: 'API', calls: usage.surfaces.rest },
            { name: 'MCP', calls: usage.surfaces.mcp },
          ].map(({ name, calls }) => (
            <div key={name} className="flex gap-1.5">
              <dt>{name}</dt>
              <dd className="text-foreground">{count(calls)}</dd>
            </div>
          ))}
        </dl>
      </div>
      {left === 0 && (
        <div className="rounded-lg border border-(--kincha) px-4 py-3.5">
          <p className="font-semibold">今月の無料枠を使い切りました</p>
          <p>
            {monthDay(usage.resetTime)}の{Number(usage.resetTime.slice(11, 13))}時まで、API も MCP も止まります。追加で使う場合は{' '}
            <a href="mailto:support@fudoki.dev" className="text-primary underline hover:no-underline">
              support@fudoki.dev
            </a>{' '}
            へ連絡してください。
          </p>
        </div>
      )}
    </Card>
  );
}

function Daily({ usage }: { usage: UsageReport }) {
  const { days } = usage;
  const busiest = days.reduce((max, day) => (day.calls > max.calls ? day : max));
  return (
    <Card aria-labelledby="daily" className="grid gap-3">
      <Title size="headline" as="h2" id="daily">
        日ごとの回数
      </Title>
      {busiest.calls === 0 ? (
        <p className="text-sm text-muted-foreground">まだ呼び出しがありません。API キーを作るか、AI のアプリに風土記をつなぐと使えます。</p>
      ) : (
        <div>
          <ol className="flex h-30 gap-[3px] border-b">
            {days.map(({ date, calls }) => (
              <li key={date} title={`${monthDay(date)} ${count(calls)}`} className="flex h-full min-w-0 flex-1 items-end justify-center">
                <span className="sr-only">{`${monthDay(date)} ${count(calls)}`}</span>
                {calls > 0 && <span className="min-h-0.5 w-full max-w-10 rounded-t-[3px] bg-primary" style={{ height: `${(calls / busiest.calls) * 100}%` }} />}
              </li>
            ))}
          </ol>
          <div className={cn('mt-3 flex gap-2 text-xs text-muted-foreground', days.length > 1 ? 'justify-between' : 'justify-center')}>
            {days.length > 1 && <span aria-hidden="true" className="shrink-0">{monthDay(days[0].date)}</span>}
            <span className="text-center">
              最多 {monthDay(busiest.date)} {count(busiest.calls)}
            </span>
            {days.length > 1 && <span aria-hidden="true" className="shrink-0">{monthDay(days[days.length - 1].date)}</span>}
          </div>
        </div>
      )}
    </Card>
  );
}

function UsageUnavailable() {
  return (
    <div role="alert" className="grid justify-items-start gap-3 rounded-2xl border p-5">
      <p>使用量を読み込めませんでした。</p>
      <Button variant="outline" size="pill" className="border-foreground" onClick={() => window.location.reload()}>
        読み込み直す
      </Button>
    </div>
  );
}

export default function UsagePage({ viewer, usage }: Props) {
  return (
    <AppShell active="usage" viewer={viewer}>
      <Title size="h1">使用量</Title>
      <div className="mt-4">
        {usage ? (
          <div className="grid gap-4">
            <FreeTier usage={usage} />
            <Daily usage={usage} />
          </div>
        ) : (
          <UsageUnavailable />
        )}
      </div>
    </AppShell>
  );
}
