import './index.css';
import { useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { GoogleMark } from '@/components/google-mark';
import { Initial } from '@/components/initial';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Title } from '@/components/ui/title';
import type { Props } from './account.server';

export default function AccountPage({ viewer, deletionFailed }: Props) {
  const [deleting, setDeleting] = useState(false);
  return (
    <AppShell active="account" viewer={viewer}>
      <div className="flex flex-col gap-6">
        <Title size="h1">アカウント</Title>
        <section aria-label="ログインしているアカウント" className="flex items-center justify-between gap-4 rounded-2xl border px-6 py-5">
          <div className="flex min-w-0 items-center gap-4">
            <Initial name={viewer.name} className="size-12 text-xl" />
            <div className="grid min-w-0 leading-snug">
              <span className="truncate font-semibold">{viewer.name}</span>
              <span className="truncate text-sm text-muted-foreground">{viewer.email}</span>
            </div>
          </div>
          <span className="flex shrink-0 items-center gap-2">
            <GoogleMark className="size-4 shrink-0" />
            Google
          </span>
        </section>
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Title size="h3" as="h2">
              退会
            </Title>
            <p className="text-sm text-muted-foreground">アカウントを削除すると、発行した API キーはすべて使えなくなります。元に戻せません。</p>
            {deletionFailed && (
              <p role="alert" className="text-destructive">
                退会を終えられませんでした。もう一度アカウントを削除してください。
              </p>
            )}
          </div>
          <Dialog>
            <DialogTrigger render={<Button variant="outline" size="pill" className="px-4 text-destructive hover:text-destructive" />}>アカウントを削除する</DialogTrigger>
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
                <DialogClose render={<Button variant="outline" size="pill" className="border-foreground" />}>やめる</DialogClose>
                <Button type="submit" size="pill" disabled={deleting} className="bg-destructive px-6 text-background hover:bg-destructive/90">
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
