import type { SubmitEvent } from 'react';
import { GoogleMark } from '@/components/google-mark';
import { Logo } from '@/components/logo';
import { Modal } from '@/components/modal';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog, DialogTitle } from '@/components/ui/dialog';
import { Title } from '@/components/ui/title';
import { DOCS } from '@/lib/links';
import { cn } from '@/lib/utils';

function continueWithEmail(event: SubmitEvent<HTMLFormElement>) {
  event.preventDefault();
  const data = new FormData(event.currentTarget, event.nativeEvent.submitter);
  window.location.assign(`/login?${new URLSearchParams({ email: String(data.get('email')), screen: String(data.get('screen')) })}`);
}

export const LoginModal = ({ failed = false }: { failed?: boolean }) => (
  <Dialog open>
    <Modal className="max-w-105">
      <div className="grid gap-6 overflow-y-auto px-5 py-8 sm:px-10 sm:py-10">
        <Logo className="h-9 w-auto justify-self-center text-primary" />
        <DialogTitle render={<Title size="h3" as="h2" />} className="text-center text-xl leading-snug font-semibold">
          ログイン・新規登録
        </DialogTitle>
        {failed && (
          <p role="alert" className="text-center text-destructive">
            ログインできませんでした。もう一度お試しください。
          </p>
        )}
        <a href="/login?provider=google" className={cn(buttonVariants({ variant: 'outline' }), 'h-12 gap-2.5 text-base')}>
          <GoogleMark className="size-5" />
          Google
        </a>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          または
          <span className="h-px flex-1 bg-border" />
        </div>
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
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button type="submit" name="screen" value="sign-in" className="h-12 text-base">
              ログイン
            </Button>
            <Button type="submit" name="screen" value="sign-up" variant="outline" className="h-12 border-foreground text-base">
              新規登録
            </Button>
          </div>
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
