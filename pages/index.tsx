import '@radix-ui/themes/styles.css';
import '@workos-inc/widgets/styles.css';
import './index.css';
import { ApiKeys, WorkOsWidgets } from '@workos-inc/widgets';
import { WorkOsLocaleProvider } from '@workos-inc/widgets-i18n';
import { AppShell } from '@/components/app-shell';
import { Title } from '@/components/ui/title';
import type { Props } from './index.server';

async function widgetToken(): Promise<string> {
  const res = await fetch('/widget-token', { cache: 'no-store' });
  if (!res.ok) throw new Error('API キーの欄を開けませんでした。頁を読み込み直してください');
  return ((await res.json()) as { token: string }).token;
}

export default function ApiKeysPage({ viewer }: Props) {
  if (!viewer) {
    return (
      <main className="mx-auto grid max-w-[720px] justify-items-start gap-4 px-4 py-8">
        <Title size="h1">API キーの発行</Title>
        <p>風土記などの API を呼ぶためのキーを発行します。Google アカウントでログインしてください。</p>
        <a className="inline-block rounded-lg bg-primary px-4 py-2 text-primary-foreground" href="/login">
          Google でログイン
        </a>
      </main>
    );
  }
  return (
    <AppShell active="keys" viewer={viewer}>
      <Title size="h1">API キー</Title>
      <p className="text-sm text-muted-foreground">キーは発行したときに一度だけ表示されます。漏れたキーはここで失効させてください（効くまで最長 5 分）。</p>
      <div className="mt-4">
        <WorkOsLocaleProvider locale="ja">
          <WorkOsWidgets>
            <ApiKeys authToken={widgetToken} scope="user" />
          </WorkOsWidgets>
        </WorkOsLocaleProvider>
      </div>
    </AppShell>
  );
}
