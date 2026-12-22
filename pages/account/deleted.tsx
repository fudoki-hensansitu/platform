import '../index.css';
import { Link } from '@void/react';
import { Logo } from '@/components/logo';
import { buttonVariants } from '@/components/ui/button';
import { Title } from '@/components/ui/title';
import { cn } from '@/lib/utils';

export default function AccountDeletedPage() {
  return (
    <main className="grid min-h-svh place-items-center px-4 py-8">
      <div className="flex w-full max-w-132 flex-col items-start gap-4 rounded-2xl border p-6">
        <Logo className="h-7 w-auto text-primary" />
        <Title size="h1">アカウントを削除しました</Title>
        <p>発行していた API キーは、最長 5 分ですべて使えなくなります。また使うときは、もう一度ログインしてください。</p>
        <Link href="/" className={cn(buttonVariants({ variant: 'outline' }), 'h-11 rounded-full border-foreground px-5')}>
          トップへ
        </Link>
      </div>
    </main>
  );
}
