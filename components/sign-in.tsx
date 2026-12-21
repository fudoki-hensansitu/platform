import { Logo } from '@/components/logo';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const DOCS = 'https://docs.fudoki.dev';

const GoogleIcon = () => (
  <svg className="size-4.5" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
    <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.5 0 20.1 0 24s1 7.5 2.7 10.8l7.8-6.2z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z" />
  </svg>
);

export function SignIn() {
  return (
    <div className="flex min-h-dvh flex-col bg-background px-4 py-8 md:px-10">
      <main className="flex flex-1 items-center justify-center">
        <div className="flex w-full max-w-90 flex-col gap-4">
          <h1 className="mb-2 flex justify-center">
            <Logo className="h-12 w-auto text-primary" />
          </h1>
          <p className="mb-6 text-center">風土記は、自治体の予算・決算・事業・議会などの非構造データを構造化するシビックテックプロジェクトです。東京都のデータを中心に拡大中。API や MCP で AI から呼び出せる OSS です。ログインすると API キーを発行できます。</p>
          <a href="/login" className={cn(buttonVariants({ variant: 'outline' }), 'h-12 w-full gap-2 rounded-full text-base')}>
            <GoogleIcon />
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
