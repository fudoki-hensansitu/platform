import { useState } from 'react';
import { Login, SCREEN_NAMES, type Screen } from '@/components/login';
import { AgentTiles } from '@/components/onboarding/agent-tiles';
import { ConnectSteps } from '@/components/onboarding/connect-steps';
import { Modal } from '@/components/onboarding/modal';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import type { Agent } from '@/lib/onboarding';
import { cn } from '@/lib/utils';

const STEPS = ['pick', 'connect', 'account', 'login'] as const;

type Step = (typeof STEPS)[number];

function Progress({ current }: { current: number }) {
  return (
    <div role="img" aria-label={`${STEPS.length}段のうち${current}段目`} className="flex h-1 shrink-0 gap-1">
      {STEPS.map((step, i) => (
        <span key={step} className={cn('flex-1', i < current ? 'bg-primary' : 'bg-border')} />
      ))}
    </div>
  );
}

export function Onboarding() {
  const [step, setStep] = useState<Step>('pick');
  const [agent, setAgent] = useState<Agent>('chatgpt');
  const [screen, setScreen] = useState<Screen>('sign-in');
  const at = STEPS.indexOf(step);
  const titles: Record<Step, string> = { pick: '何から使いますか？', connect: '風土記をつなぐ', account: 'アカウントはありますか？', login: SCREEN_NAMES[screen] };
  const openLogin = (chosen: Screen) => {
    setScreen(chosen);
    setStep('login');
  };

  return (
    <Dialog open>
      <Modal
        title={titles[step]}
        progress={<Progress current={at + 1} />}
        footer={
          <>
            <Button variant="ghost" size="pill" className="px-3" onClick={() => (step === 'pick' ? openLogin('sign-in') : setStep(STEPS[at - 1]!))}>
              {step === 'pick' ? 'スキップ' : '戻る'}
            </Button>
            {(step === 'pick' || step === 'connect') && (
              <Button size="pill" onClick={() => setStep(STEPS[at + 1]!)}>
                次へ
              </Button>
            )}
          </>
        }
      >
        {step === 'pick' && <AgentTiles selected={agent} onSelect={setAgent} />}
        {step === 'connect' && <ConnectSteps agent={agent} />}
        {step === 'account' && (
          <div className="grid gap-3">
            <Button size="pill" className="text-base" onClick={() => openLogin('sign-up')}>
              新規登録
            </Button>
            <Button variant="outline" size="pill" className="border-foreground text-base" onClick={() => openLogin('sign-in')}>
              ログイン
            </Button>
          </div>
        )}
        {step === 'login' && <Login screen={screen} onSwitch={setScreen} />}
      </Modal>
    </Dialog>
  );
}
