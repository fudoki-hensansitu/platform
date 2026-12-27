import { CheckIcon, CopyIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { AgentTiles } from '@/components/onboarding/agent-tiles';
import { ConnectSteps } from '@/components/onboarding/connect-steps';
import { useCopy } from '@/components/onboarding/copy';
import { StepModal } from '@/components/onboarding/step-modal';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Title } from '@/components/ui/title';
import type { Agent } from '@/lib/onboarding';
import type { Viewer } from '@/lib/viewer';

const QUESTIONS = ['品川区のR7年度の事業評価で、廃止とされた事業は？', '品川区の子どもの医療費助成、4年でどう変わった？', '三鷹市と八王子市、福祉に使う割合はどっちが大きい？'];

function Question({ text }: { text: string }) {
  const { copied, copy } = useCopy(text);
  const CopyState = copied ? CheckIcon : CopyIcon;
  return (
    <li className="border-b">
      <button type="button" onClick={copy} className="flex min-h-13 w-full items-center justify-between gap-4 rounded-sm px-1 py-2 text-left text-[15px] leading-relaxed outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50">
        {text}
        <CopyState className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span aria-live="polite" className="sr-only">
          {copied ? 'コピーしました' : 'コピー'}
        </span>
      </button>
    </li>
  );
}

export function Home({ viewer }: { viewer: Viewer | null }) {
  const [agent, setAgent] = useState<Agent>('chatgpt');
  const [connecting, setConnecting] = useState(false);
  return (
    <AppShell active="home" viewer={viewer}>
      <Title size="h1">ホーム</Title>
      <section className="mt-8 grid max-w-180 gap-3">
        <Title size="h3" as="h2">
          つなぐ
        </Title>
        <AgentTiles
          onSelect={(selected) => {
            setAgent(selected);
            setConnecting(true);
          }}
        />
      </section>
      <section className="mt-8 grid max-w-180 gap-3">
        <Title size="h3" as="h2">
          聞いてみる
        </Title>
        <ul className="border-t">
          {QUESTIONS.map((text) => (
            <Question key={text} text={text} />
          ))}
        </ul>
      </section>
      <Dialog open={connecting} onOpenChange={setConnecting}>
        <StepModal
          title="風土記をつなぐ"
          footer={
            <Button size="pill" className="ml-auto" onClick={() => setConnecting(false)}>
              完了
            </Button>
          }
        >
          <ConnectSteps agent={agent} />
        </StepModal>
      </Dialog>
    </AppShell>
  );
}
