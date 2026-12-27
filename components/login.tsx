import { useState } from 'react';
import { Modal } from '@/components/onboarding/modal';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { DOCS } from '@/lib/links';
import { cn } from '@/lib/utils';

export type Screen = 'sign-in' | 'sign-up';

export const SCREEN_NAMES: Record<Screen, string> = { 'sign-in': 'ログイン', 'sign-up': '新規登録' };

const OTHER = { 'sign-in': { lead: 'はじめての方は', screen: 'sign-up' }, 'sign-up': { lead: '登録済みの方は', screen: 'sign-in' } } as const;

export function Login({ screen, onSwitch, failed = false }: { screen: Screen; onSwitch: (screen: Screen) => void; failed?: boolean }) {
  const other = OTHER[screen];
  return (
    <>
      {failed && (
        <p role="alert" className="text-destructive">
          ログインできませんでした。もう一度お試しください。
        </p>
      )}
      <a href={`/login?screen=${screen}`} className={cn(buttonVariants({ size: 'pill' }), 'w-full text-base')}>
        {SCREEN_NAMES[screen]}へ進む
      </a>
      <p className="text-sm text-muted-foreground">
        {other.lead}
        <Button variant="link" size="inline" className="px-1 underline" onClick={() => onSwitch(other.screen)}>
          {SCREEN_NAMES[other.screen]}
        </Button>
      </p>
      <p className="flex gap-4 text-xs text-muted-foreground">
        <a href={`${DOCS}/terms`} className="underline hover:no-underline">
          利用規約
        </a>
        <a href={`${DOCS}/privacy`} className="underline hover:no-underline">
          プライバシーポリシー
        </a>
      </p>
    </>
  );
}

export function LoginModal({ failed }: { failed: boolean }) {
  const [screen, setScreen] = useState<Screen>('sign-in');
  return (
    <Dialog open>
      <Modal title={SCREEN_NAMES[screen]} className="max-w-100">
        <Login screen={screen} onSwitch={setScreen} failed={failed} />
      </Modal>
    </Dialog>
  );
}
