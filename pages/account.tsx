import './index.css';
import { useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Title } from '@/components/ui/title';
import type { Props } from './account.server';

function GoogleMark() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.5 0 20.1 0 24s1 7.5 2.7 10.8l7.8-6.2z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export default function AccountPage({ viewer }: Props) {
  const [deleting, setDeleting] = useState(false);
  return (
    <AppShell active="account" viewer={viewer}>
      <div className="flex flex-col gap-6">
        <Title size="h1">アカウント</Title>
        <section aria-label="ログインしているアカウント" className="flex items-center justify-between gap-4 rounded-2xl border px-6 py-5">
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-secondary text-xl font-medium text-secondary-foreground" aria-hidden="true">
              {viewer.name.slice(0, 1).toUpperCase()}
            </span>
            <div className="grid min-w-0 leading-snug">
              <span className="truncate font-semibold">{viewer.name}</span>
              <span className="truncate text-sm text-muted-foreground">{viewer.email}</span>
            </div>
          </div>
          <span className="flex shrink-0 items-center gap-2">
            <GoogleMark />
            Google
          </span>
        </section>
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Title size="h3" as="h2">
              退会
            </Title>
            <p className="text-sm text-muted-foreground">アカウントを削除すると、発行した API キーはすべて使えなくなります。元に戻せません。</p>
          </div>
          <Dialog>
            <DialogTrigger render={<Button variant="outline" className="h-11 rounded-full px-4 text-destructive hover:text-destructive" />}>アカウントを削除する</DialogTrigger>
            <DialogContent showCloseButton={false} className="text-base sm:max-w-132">
              <DialogTitle render={<Title size="h3" as="h2" />}>アカウントを削除しますか</DialogTitle>
              <DialogDescription className="text-base text-foreground">発行した API キーは、最長 5 分ですべて使えなくなります。元に戻せません。</DialogDescription>
              <form
                method="post"
                action="/account/delete"
                className="flex justify-end gap-3"
                onSubmit={(event) => {
                  if (deleting) event.preventDefault();
                  setDeleting(true);
                }}
              >
                <DialogClose render={<Button variant="outline" className="h-11 rounded-full border-foreground px-5" />}>やめる</DialogClose>
                <Button type="submit" disabled={deleting} className="h-11 rounded-full bg-destructive px-6 text-background hover:bg-destructive/90">
                  削除する
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </section>
      </div>
    </AppShell>
  );
}
