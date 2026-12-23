import { GoogleMark } from '@/components/google-mark';
import { Logo } from '@/components/logo';
import { buttonVariants } from '@/components/ui/button';
import { DOCS } from '@/lib/links';
import { cn } from '@/lib/utils';

export function SignIn({ failed }: { failed: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background px-4 py-8 md:px-10">
      <main className="flex flex-1 items-center justify-center">
        <div className="flex w-full max-w-90 flex-col gap-4">
          <h1 className="mb-2 flex justify-center">
            <Logo className="h-12 w-auto text-primary" />
          </h1>
          <p className="mb-6 text-center">風土記は、自治体の予算・決算・事業・議会などの非構造データを構造化するシビックテックプロジェクトです。東京都のデータを中心に拡大中。API や MCP で AI から呼び出せる OSS です。ログインすると API キーを発行できます。</p>
          {failed && (
            <p role="alert" className="text-center text-destructive">
              ログインできませんでした。もう一度お試しください。
            </p>
          )}
          <a href="/login" className={cn(buttonVariants({ variant: 'outline' }), 'h-12 w-full gap-2 rounded-full text-base')}>
            <GoogleMark className="size-4.5" />
            Google で続行
          </a>
        </div>
      </main>
      <footer className="flex justify-center gap-4 text-xs text-muted-foreground">
        <a href={`${DOCS}/terms`} className="underline hover:no-underline">
          利用規約
        </a>
        <span aria-hidden="true">|</span>
        <a href={`${DOCS}/privacy`} className="underline hover:no-underline">
          プライバシーポリシー
        </a>
      </footer>
    </div>
  );
}
