import './index.css';
import { ChartBarIcon } from '@phosphor-icons/react';
import { Link } from '@void/react';
import type { ComponentProps } from 'react';
import { AppShell } from '@/components/app-shell';
import { Button, buttonVariants } from '@/components/ui/button';
import { Title } from '@/components/ui/title';
import type { UsageReport } from '@/lib/usage/usecase';
import { cn } from '@/lib/utils';
import type { Props } from './usage.server';

const MICROS_PER_YEN = 1_000_000;
const SURFACE_NAMES = { rest: 'API', mcp: 'MCP' };

const yen = (micros: number) => (micros / MICROS_PER_YEN).toLocaleString('ja-JP', { maximumFractionDigits: 6 });
const month = (date: string) => `${Number(date.slice(5, 7))}月`;
const monthDay = (date: string) => `${month(date)}${Number(date.slice(8, 10))}日`;

const Card = ({ className, ...props }: ComponentProps<'section'>) => <section className={cn('rounded-2xl border p-5 tabular-nums', className)} {...props} />;

function FreeTier({ usage, className }: { usage: UsageReport; className?: string }) {
  const { remainingMicros, free } = usage;
  const freeUsedMicros = free.grantedMicros - free.remainingMicros;
  const stopped = remainingMicros === 0;
  return (
    <Card aria-labelledby="free-tier" className={cn('grid content-start gap-3', className)}>
      <Title size="headline" as="h2" id="free-tier">
        無料枠
      </Title>
      <p className="flex items-baseline gap-1">
        残り
        <Title size="display" as="span">
          {yen(remainingMicros)}
        </Title>
        円
      </p>
      <div>
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm text-muted-foreground">
          {month(usage.days[0].date)}
          <b className="text-xl font-semibold text-foreground">{yen(freeUsedMicros)}</b>/ {yen(free.grantedMicros)}円
        </p>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
          <div className={cn('h-full', stopped ? 'bg-(--kincha)' : 'bg-primary')} style={{ width: `${(freeUsedMicros / free.grantedMicros) * 100}%` }} />
        </div>
      </div>
      {stopped && (
        <div className="rounded-lg border border-(--kincha) px-4 py-3.5">
          <p className="font-semibold">今月の無料枠を使い切りました</p>
          <p>
            {monthDay(free.resetTime)}の{Number(free.resetTime.slice(11, 13))}時まで、API と MCP の呼び出しは止まります。追加で使う場合は{' '}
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

function Surfaces({ usage }: { usage: UsageReport }) {
  return (
    <Card aria-label="API と MCP の内訳">
      <dl className="divide-y">
        {usage.surfaces.map(({ surface, amountMicros, calls }) => (
          <div key={surface} className="flex justify-between gap-3 py-1.5">
            <dt>{SURFACE_NAMES[surface]}</dt>
            <dd>
              <b className="font-semibold">{yen(amountMicros)}円</b>
              <span className="ml-2 text-sm text-muted-foreground">{calls.toLocaleString('ja-JP')}回</span>
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function Daily({ usage }: { usage: UsageReport }) {
  const { days } = usage;
  const busiest = days.reduce((max, day) => (day.amountMicros > max.amountMicros ? day : max));
  const top = Math.max(busiest.amountMicros, MICROS_PER_YEN);
  return (
    <Card aria-labelledby="daily" className="grid gap-3 min-[900px]:col-span-full">
      <Title size="headline" as="h2" id="daily">
        日ごとの金額
      </Title>
      <div>
        <ol className="flex h-30 gap-[3px] border-b">
          {days.map(({ date, amountMicros }) => (
            <li key={date} title={`${monthDay(date)} ${yen(amountMicros)}円`} className="flex h-full min-w-0 flex-1 items-end justify-center">
              <span className="sr-only">{`${monthDay(date)} ${yen(amountMicros)}円`}</span>
              {amountMicros > 0 && <span className="min-h-0.5 w-full max-w-10 rounded-t-[3px] bg-primary" style={{ height: `${(amountMicros / top) * 100}%` }} />}
            </li>
          ))}
        </ol>
        <div className={cn('mt-3 flex gap-2 text-xs text-muted-foreground', days.length > 1 ? 'justify-between' : 'justify-center')}>
          {days.length > 1 && <span aria-hidden="true" className="shrink-0">{monthDay(days[0].date)}</span>}
          <span className="text-center">
            最多 {monthDay(busiest.date)} {yen(busiest.amountMicros)}円
          </span>
          {days.length > 1 && <span aria-hidden="true" className="shrink-0">{monthDay(days[days.length - 1].date)}</span>}
        </div>
      </div>
    </Card>
  );
}

function NoCalls() {
  return (
    <Card aria-labelledby="no-calls" className="grid min-h-70 content-center justify-items-center gap-5 px-6 py-10 text-center min-[900px]:col-span-full">
      <ChartBarIcon className="size-10 text-muted-foreground" aria-hidden="true" />
      <Title size="headline" as="h2" id="no-calls">
        今月の呼び出しはまだありません
      </Title>
      <Link href="/" className={cn(buttonVariants({ size: 'pill' }))}>
        つなぎ方を見る
      </Link>
    </Card>
  );
}

function UsageReportCards({ usage }: { usage: UsageReport }) {
  const unused = usage.usedMicros === 0;
  return (
    <div className="grid gap-4 min-[900px]:grid-cols-[3fr_2fr]">
      <FreeTier usage={usage} className={cn(unused && 'min-[900px]:col-span-full')} />
      {unused ? (
        <NoCalls />
      ) : (
        <>
          <Surfaces usage={usage} />
          <Daily usage={usage} />
        </>
      )}
    </div>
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
        {usage ? <UsageReportCards usage={usage} /> : <UsageUnavailable />}
      </div>
    </AppShell>
  );
}
