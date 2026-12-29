import { SignInIcon, UserPlusIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { AuthModal } from '@/components/auth-modal';
import { AGENT_NAMES, AgentMark, AgentTiles } from '@/components/onboarding/agent-tiles';
import { ConnectSteps } from '@/components/onboarding/connect-steps';
import { StepModal } from '@/components/onboarding/step-modal';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { useAgent } from '@/lib/onboarding';
import { cn } from '@/lib/utils';

const STEPS = ['pick', 'connect', 'account'] as const;

type Step = (typeof STEPS)[number];

const TITLES: Record<Step, string> = { pick: 'どのAIから使いますか？', connect: '風土記をつなぐ', account: 'アカウント' };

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

function AccountChoice({ onSelect }: { onSelect: (screen: 'sign-in' | 'sign-up') => void }) {
  return (
    <>
      <p className="text-lg font-semibold">あと一歩です。</p>
      <p className="text-muted-foreground">ログインすると、使用量と残高を確かめられます。</p>
      <div className="flex flex-col justify-center gap-2 py-2 sm:flex-row sm:gap-6">
        <Button size="pill" className="px-10" onClick={() => onSelect('sign-up')}>
          <UserPlusIcon aria-hidden="true" />
          新規登録
        </Button>
        <Button variant="ghost" size="pill" className="px-10" onClick={() => onSelect('sign-in')}>
          <SignInIcon aria-hidden="true" />
          ログイン
        </Button>
      </div>
    </>
  );
}

export function Onboarding() {
  const [step, setStep] = useState<Step | 'sign-in' | 'sign-up'>('pick');
  const [agent, setAgent] = useAgent();
  if (step === 'sign-in' || step === 'sign-up') return <AuthModal initial={step} />;

  return (
    <Dialog open>
      <StepModal
        title={TITLES[step]}
        progress={<Progress step={step} />}
        footer={
          <>
            <Button variant="ghost" size="pill" className="px-3" onClick={() => setStep(step === 'pick' ? 'sign-in' : step === 'connect' ? 'pick' : 'connect')}>
              {step === 'pick' ? 'スキップ' : '戻る'}
            </Button>
            {step !== 'account' && (
              <Button size="pill" onClick={() => setStep(step === 'pick' ? 'connect' : 'account')}>
                次へ
              </Button>
            )}
          </>
        }
      >
        {step === 'pick' && <AgentTiles selected={agent} onSelect={setAgent} />}
        {step === 'connect' && (
          <>
            <p className="flex items-center gap-2 font-semibold">
              <AgentMark agent={agent} />
              {AGENT_NAMES[agent]}
            </p>
            <ConnectSteps agent={agent} />
          </>
        )}
        {step === 'account' && <AccountChoice onSelect={setStep} />}
      </StepModal>
    </Dialog>
  );
}
