import './index.css';
import type { ErrorPageProps } from '@void/react';
import { Logo } from '@/components/logo';
import { Title } from '@/components/ui/title';

// 文ごとに行を分け、行の中は句ごとに折る（語の途中で折らない）
const RETRY = ['しばらくしてから', '読み込み直してください。'];
const MESSAGES: Record<number, string[][]> = {
  503: [['いま使えません。'], RETRY],
};
const FALLBACK = [['うまく表示できませんでした。'], RETRY];

export default function ErrorPage({ error }: ErrorPageProps) {
  return (
    <main className="grid min-h-svh place-items-center px-4">
      <div className="grid w-full max-w-[480px] justify-items-start gap-4 rounded-2xl border p-6">
        <Logo className="h-7 w-auto text-primary" />
        <Title size="display" as="h1">
          {error.status}
        </Title>
        <p>
          {(MESSAGES[error.status] ?? FALLBACK).map((line) => (
            <span key={line.join('')} className="block">
              {line.map((phrase) => (
                <span key={phrase} className="inline-block">
                  {phrase}
                </span>
              ))}
            </span>
          ))}
        </p>
      </div>
    </main>
  );
}
