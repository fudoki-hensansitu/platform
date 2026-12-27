import { useState } from 'react';
import { LoginModal } from '@/components/login-modal';
import { AgentTiles } from '@/components/onboarding/agent-tiles';
import { ConnectSteps } from '@/components/onboarding/connect-steps';
import { StepModal } from '@/components/onboarding/step-modal';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import type { Agent } from '@/lib/onboarding';
import { cn } from '@/lib/utils';

const STEPS = ['pick', 'connect', 'login'] as const;

type Step = (typeof STEPS)[number];

function Progress({ step }: { step: Step }) {
  const current = STEPS.indexOf(step) + 1;
  return (
    <div role="img" aria-label={`${STEPS.length}段のうち${current}段目`} className="flex h-1 shrink-0 gap-1">
      {STEPS.map((each, i) => (
        <span key={each} className={cn('flex-1', i < current ? 'bg-primary' : 'bg-border')} />
      ))}
    </div>
  );
}

export function Onboarding() {
  const [step, setStep] = useState<Step>('pick');
  const [agent, setAgent] = useState<Agent>('chatgpt');
  if (step === 'login') return <LoginModal />;

  const picking = step === 'pick';
  return (
    <Dialog open>
      <StepModal
        title={picking ? '何から使いますか？' : '風土記をつなぐ'}
        progress={<Progress step={step} />}
        footer={
          <>
            <Button variant="ghost" size="pill" className="px-3" onClick={() => setStep(picking ? 'login' : 'pick')}>
              {picking ? 'スキップ' : '戻る'}
            </Button>
            <Button size="pill" onClick={() => setStep(picking ? 'connect' : 'login')}>
              次へ
            </Button>
          </>
        }
      >
        {picking ? <AgentTiles selected={agent} onSelect={setAgent} /> : <ConnectSteps agent={agent} />}
      </StepModal>
    </Dialog>
  );
}
