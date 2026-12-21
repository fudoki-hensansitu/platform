import '@radix-ui/themes/styles.css';
import '@workos-inc/widgets/styles.css';
import './index.css';
import './api-keys.css';
import { ApiKeys, WorkOsWidgets, type WorkOsWidgetsProps } from '@workos-inc/widgets';
import { WorkOsLocaleProvider } from '@workos-inc/widgets-i18n';
import { useCallback, useRef, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { SignIn } from '@/components/sign-in';
import { Button } from '@/components/ui/button';
import { Title } from '@/components/ui/title';
import type { Props } from './index.server';

const THEME: WorkOsWidgetsProps['theme'] = { accentColor: 'green', grayColor: 'sand', radius: 'medium', panelBackground: 'solid' };

const ELEMENTS: WorkOsWidgetsProps['elements'] = {
  primaryButton: { radius: 'full' },
  secondaryButton: { radius: 'full' },
  destructiveButton: { radius: 'full' },
};

function KeysUnavailable() {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-kincha bg-background px-5 py-4">
      <p>API キーの欄を開けませんでした。頁を読み込み直してください。</p>
      <Button variant="outline" size="lg" className="h-11 rounded-full border-foreground px-5" onClick={() => window.location.reload()}>
        読み込み直す
      </Button>
    </div>
  );
}

const FIRST_LOAD_ATTEMPTS = 3;

function fetchWidgetToken(): Promise<string | null> {
  return fetch('/widget-token', { cache: 'no-store' })
    .then((res) => (res.ok ? (res.json() as Promise<{ token?: unknown }>) : null))
    .then((body) => (typeof body?.token === 'string' ? body.token : null))
    .catch(() => null);
}

function KeysWidget() {
  const [failed, setFailed] = useState(false);
  const loaded = useRef(false);
  const authToken = useCallback(async () => {
    for (let attempt = 1; ; attempt++) {
      const token = await fetchWidgetToken();
      if (token) {
        loaded.current = true;
        return token;
      }
      if (loaded.current) throw new Error('widget token unavailable');
      if (attempt === FIRST_LOAD_ATTEMPTS) {
        setFailed(true);
        throw new Error('widget token unavailable');
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }, []);

  if (failed) return <KeysUnavailable />;
  return (
    <WorkOsLocaleProvider locale="ja">
      <WorkOsWidgets theme={THEME} elements={ELEMENTS}>
        <ApiKeys authToken={authToken} scope="user" />
      </WorkOsWidgets>
    </WorkOsLocaleProvider>
  );
}

export default function ApiKeysPage({ viewer }: Props) {
  if (!viewer) return <SignIn />;
  return (
    <AppShell active="keys" viewer={viewer}>
      <Title size="h1">API キー</Title>
      <p className="text-sm text-muted-foreground">発行したときに一度だけ表示します。漏れたキーはここで失効させてください（効くまで最長 5 分）。</p>
      <div className="mt-4">
        <KeysWidget />
      </div>
    </AppShell>
  );
}
