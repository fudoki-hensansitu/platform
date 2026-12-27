import type { ReactNode } from 'react';
import { AGENT_NAMES, AgentMark } from '@/components/onboarding/agent-tiles';
import { CopyLine } from '@/components/onboarding/copy';
import type { Agent } from '@/lib/onboarding';

const MCP = 'https://api.fudoki.dev/mcp';

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener" className="text-primary underline hover:no-underline">
    {children}
  </a>
);

const B = ({ children }: { children: ReactNode }) => <b className="font-semibold">{children}</b>;

const STEPS: Record<Agent, { text: ReactNode; copy?: string }[]> = {
  chatgpt: [
    { text: <>パソコンで <Out href="https://chatgpt.com/plugins">ChatGPT のプラグイン</Out>を開き、<B>追加</B>から<B>カスタム MCP サーバーを追加</B>を選ぶ</> },
    { text: <>名前に<B>風土記</B>、サーバーの URL に次を入れる。認証は <B>OAuth</B> のまま変えない</>, copy: MCP },
    { text: <>注意を読んで<B>理解したうえで続けます</B>にチェックを入れ、<B>プラグインとして作成</B>を押す</> },
    { text: 'できたプラグインをインストールし、ログインして接続を許可する' },
  ],
  claude: [
    { text: <>パソコンで <Out href="https://claude.ai/customize/connectors">Claude のコネクタ</Out>を開き、<B>追加</B>から<B>カスタムコネクタを追加</B>を選ぶ</> },
    { text: <>サーバー URL に次を入れ、<B>続ける</B>を押す</>, copy: MCP },
    { text: '認証は変えずに追加する' },
    { text: <><B>接続</B>を押し、ログインして接続を許可する</> },
  ],
  'claude-code': [
    { text: 'ターミナルで実行する', copy: `claude mcp add --transport http --scope user fudoki ${MCP}` },
    { text: <>新しいセッションの <B>/mcp</B> で fudoki を選び、ログインする</> },
  ],
  codex: [
    { text: 'ターミナルで実行する', copy: `codex mcp add fudoki --url ${MCP}` },
    { text: '続けて実行し、開いた画面でログインする', copy: 'codex mcp login fudoki' },
  ],
  cursor: [
    { text: <><B>~/.cursor/mcp.json</B> に、今ある設定を残して足す</>, copy: `{ "mcpServers": { "fudoki": { "url": "${MCP}" } } }` },
    { text: '設定の画面で fudoki を有効にし、ログインする' },
  ],
  other: [
    { text: '設定の「コネクタ」「連携」「MCP」に、次の URL を足す', copy: MCP },
    { text: 'ログインして接続を許可する' },
  ],
};

export const ConnectSteps = ({ agent }: { agent: Agent }) => (
  <>
    <p className="flex items-center gap-2 font-semibold">
      <AgentMark agent={agent} />
      {AGENT_NAMES[agent]}
    </p>
    <ol className="grid list-decimal gap-3 pl-6 marker:text-muted-foreground">
      {STEPS[agent].map(({ text, copy }, i) => (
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
  </>
);
