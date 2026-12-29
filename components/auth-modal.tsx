import { type SubmitEvent, useRef, useState } from 'react';
import { GoogleMark } from '@/components/google-mark';
import { Logo } from '@/components/logo';
import { Modal } from '@/components/modal';
import { Or } from '@/components/or';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { DOCS } from '@/lib/links';
import { cn } from '@/lib/utils';

type Screen = 'sign-in' | 'sign-up';

const SCREENS: Record<Screen, { title: string; consentLead: string }> = {
  'sign-in': { title: 'ログイン', consentLead: '初めての方は、' },
  'sign-up': { title: '新規登録', consentLead: '' },
};

const SCREEN_ORDER: Screen[] = ['sign-in', 'sign-up'];

export function AuthModal({ initial, failed = false }: { initial: Screen; failed?: boolean }) {
  const [screen, setScreen] = useState(initial);
  const google = useRef<HTMLAnchorElement>(null);
  const { title, consentLead } = SCREENS[screen];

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
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <div role="group" aria-label="ログインか新規登録かを選ぶ" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            {SCREEN_ORDER.map((each) => (
              <button
                key={each}
                type="button"
                aria-pressed={each === screen}
                onClick={() => setScreen(each)}
                className={cn(
                  'h-11 rounded-lg text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  each === screen ? 'bg-primary font-semibold text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {SCREENS[each].title}
              </button>
            ))}
          </div>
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
