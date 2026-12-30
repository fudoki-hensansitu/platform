import '@radix-ui/themes/styles.css';
import '@workos-inc/widgets/styles.css';
import './index.css';
import './api-keys.css';
import { ApiKeys, WorkOsWidgets, type WorkOsWidgetsProps } from '@workos-inc/widgets';
import { WorkOsLocaleProvider } from '@workos-inc/widgets-i18n';
import { Link } from '@void/react';
import { useCallback, useRef, useState } from 'react';
import { ApiKeysWording } from '@/components/api-keys-wording';
import { AppShell } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Title } from '@/components/ui/title';
import type { Props } from './api-keys.server';

const THEME: WorkOsWidgetsProps['theme'] = { accentColor: 'green', grayColor: 'sand', radius: 'medium', panelBackground: 'solid' };

const ELEMENTS: WorkOsWidgetsProps['elements'] = {
  primaryButton: { radius: 'full' },
  secondaryButton: { radius: 'full' },
  destructiveButton: { radius: 'full' },
};

function KeysUnavailable() {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-4 text-destructive">
      <p>キーを読み込めませんでした。</p>
      <Button variant="outline" size="pill" className="border-foreground text-foreground" onClick={() => window.location.reload()}>
        もう一度読み込む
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
        <ApiKeysWording>
          <ApiKeys authToken={authToken} scope="user" />
        </ApiKeysWording>
      </WorkOsWidgets>
    </WorkOsLocaleProvider>
  );
}

export default function ApiKeysPage({ viewer }: Props) {
  return (
    <AppShell active="keys" viewer={viewer}>
      <Title size="h1">API キー</Title>
      <p className="mt-1 text-sm text-muted-foreground">
        ChatGPT や Claude には、キーなしで
        <Link href="/" className="text-primary underline hover:no-underline">
          つなげます
        </Link>
      </p>
      <div className="mt-4">
        <KeysWidget />
      </div>
    </AppShell>
  );
}
