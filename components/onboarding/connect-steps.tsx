import type { ReactNode } from 'react';
import { CopyLine } from '@/components/onboarding/copy';
import { Or } from '@/components/or';
import { buttonVariants } from '@/components/ui/button';
import type { Agent } from '@/lib/onboarding';
import { cn } from '@/lib/utils';

const MCP = 'https://api.fudoki.dev/mcp';
const REPO = 'fudoki-hensansitu/fudoki';

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener" className="text-primary underline hover:no-underline">
    {children}
  </a>
);

const B = ({ children }: { children: ReactNode }) => <b className="font-semibold">{children}</b>;

type Step = { text: ReactNode; copy?: string };

type Connect = { button?: { label: string; href: string }; plugin?: Step[]; manual: Step[] };

const CONNECT: Record<Agent, Connect> = {
  chatgpt: {
    manual: [
      { text: <>パソコンで <Out href="https://chatgpt.com/plugins">ChatGPT のプラグイン</Out>を開き、<B>追加</B>から<B>カスタム MCP サーバーを追加</B>を選ぶ</> },
      { text: <>名前に<B>風土記</B>、サーバーの URL に次を入れる。認証は <B>OAuth</B> のまま変えない</>, copy: MCP },
      { text: <>注意を読んで<B>理解したうえで続けます</B>にチェックを入れ、<B>プラグインとして作成</B>を押す</> },
      { text: 'できたプラグインをインストールし、ログインして接続を許可する' },
    ],
  },
  claude: {
    button: { label: 'Claude に追加', href: `https://claude.ai/customize/connectors?${new URLSearchParams({ modal: 'add-custom-connector', connectorName: '風土記', connectorUrl: MCP })}` },
    manual: [
      { text: <>パソコンで <Out href="https://claude.ai/customize/connectors">Claude のコネクタ</Out>を開き、<B>追加</B>から<B>カスタムコネクタを追加</B>を選ぶ</> },
      { text: <>サーバー URL に次を入れ、<B>続ける</B>を押す</>, copy: MCP },
      { text: '認証は変えずに追加する' },
      { text: <><B>接続</B>を押し、ログインして接続を許可する</> },
    ],
  },
  'claude-code': {
    plugin: [
      { text: 'ターミナルで実行し、プラグインを入れる', copy: `claude plugin install fudoki --marketplace ${REPO}` },
      { text: <>新しいセッションの <B>/mcp</B> で fudoki を選び、ログインする</> },
    ],
    manual: [
      { text: 'ターミナルで実行する', copy: `claude mcp add --transport http --scope user fudoki ${MCP}` },
      { text: <>新しいセッションの <B>/mcp</B> で fudoki を選び、ログインする</> },
    ],
  },
  codex: {
    plugin: [
      { text: 'ターミナルで実行し、プラグインを入れる', copy: `codex plugin marketplace add ${REPO}\ncodex plugin add fudoki@fudoki-plugins` },
      { text: '続けて実行し、開いた画面でログインする', copy: 'codex mcp login fudoki' },
    ],
    manual: [
      { text: 'ターミナルで実行する', copy: `codex mcp add fudoki --url ${MCP}` },
      { text: '続けて実行し、開いた画面でログインする', copy: 'codex mcp login fudoki' },
    ],
  },
  cursor: {
    button: { label: 'Grok Build に追加', href: `cursor://anysphere.cursor-deeplink/mcp/install?name=fudoki&config=${encodeURIComponent(btoa(JSON.stringify({ url: MCP })))}` },
    manual: [
      { text: <><B>~/.cursor/mcp.json</B> に、今ある設定を残して足す</>, copy: `{ "mcpServers": { "fudoki": { "url": "${MCP}" } } }` },
      { text: '設定の画面で fudoki を有効にし、ログインする' },
    ],
  },
  other: {
    manual: [
      { text: '設定の「コネクタ」「連携」「MCP」に、次の URL を足す', copy: MCP },
      { text: 'ログインして接続を許可する' },
    ],
  },
};

const Steps = ({ steps }: { steps: Step[] }) => (
  <ol className="grid list-decimal gap-3 pl-6 marker:text-muted-foreground">
    {steps.map(({ text, copy }, i) => (
      <li key={i} className="min-w-0 pl-1">
        {text}
        {copy && (
          <div className="mt-2">
            <CopyLine text={copy} />
          </div>
        )}
      </li>
    ))}
  </ol>
);

export function ConnectSteps({ agent }: { agent: Agent }) {
  const { button, plugin, manual } = CONNECT[agent];
  return (
    <>
      {button && (
        <a href={button.href} target="_blank" rel="noopener" className={cn(buttonVariants(), 'h-12 text-base')}>
          {button.label}
        </a>
      )}
      {plugin && <Steps key={`${agent}-plugin`} steps={plugin} />}
      {(button || plugin) && <Or>または、マニュアルで</Or>}
      <Steps key={`${agent}-manual`} steps={manual} />
    </>
  );
}
