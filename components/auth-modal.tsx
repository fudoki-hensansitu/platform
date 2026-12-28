import { type SubmitEvent, useRef, useState } from 'react';
import { GoogleMark } from '@/components/google-mark';
import { Logo } from '@/components/logo';
import { Modal } from '@/components/modal';
import { Or } from '@/components/or';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Title } from '@/components/ui/title';
import { DOCS } from '@/lib/links';
import { cn } from '@/lib/utils';

type Screen = 'sign-in' | 'sign-up';

const SCREENS: Record<Screen, { title: string; consentLead: string; ask: string; other: Screen }> = {
  'sign-in': { title: 'ログイン', consentLead: '初めての方は、', ask: '初めての方は', other: 'sign-up' },
  'sign-up': { title: '新規登録', consentLead: '', ask: '登録済みの方は', other: 'sign-in' },
};

export function AuthModal({ initial, failed = false }: { initial: Screen; failed?: boolean }) {
  const [screen, setScreen] = useState(initial);
  const google = useRef<HTMLAnchorElement>(null);
  const { title, consentLead, ask, other } = SCREENS[screen];

  function continueWithEmail(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email'));
    window.location.assign(`/login?${new URLSearchParams({ email, screen })}`);
  }

  return (
    <Dialog open>
      <Modal className="max-w-105" initialFocus={google}>
        <div className="grid gap-6 overflow-y-auto px-5 py-8 sm:px-10 sm:py-10">
          <Logo className="h-9 w-auto justify-self-center text-primary" />
          <DialogTitle render={<Title size="h3" as="h2" />} className="text-center text-xl leading-snug font-semibold">
            {title}
          </DialogTitle>
          {failed && screen === initial && (
            <p role="alert" className="text-center text-destructive">
              ログインできませんでした。もう一度お試しください。
            </p>
          )}
          <DialogDescription className="text-center text-foreground">
            {consentLead}
            <a href={`${DOCS}/terms`} target="_blank" rel="noopener" className="text-primary underline hover:no-underline">
              利用規約
            </a>
            に同意して登録します。
          </DialogDescription>
          <a ref={google} href="/login?provider=google" className={cn(buttonVariants({ variant: 'outline' }), 'h-12 gap-2.5 text-base')}>
            <GoogleMark className="size-5" />
            Google で{title}
          </a>
          <Or>または</Or>
          <form onSubmit={continueWithEmail} className="grid gap-2">
            <label htmlFor="email" className="text-sm font-medium">
              メールアドレス
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="h-12 min-w-0 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <Button type="submit" className="mt-3 h-12 text-base">
              {title}
            </Button>
          </form>
          <p className="flex items-center justify-center text-sm text-muted-foreground">
            {ask}
            <Button variant="link" className="h-11 px-2 font-semibold underline" onClick={() => setScreen(other)}>
              {SCREENS[other].title}
            </Button>
          </p>
          <p className="flex justify-center gap-4 text-xs text-muted-foreground">
            <a href={`${DOCS}/terms`} className="underline hover:no-underline">
              利用規約
            </a>
            <a href={`${DOCS}/privacy`} className="underline hover:no-underline">
              プライバシーポリシー
            </a>
          </p>
        </div>
      </Modal>
    </Dialog>
  );
}
