import { CheckIcon, CopyIcon } from '@phosphor-icons/react';
import { useState } from 'react';

export function useCopy(text: string) {
  const [copied, setCopied] = useState(false);
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  return { copied, copy };
}

export function CopyLine({ text }: { text: string }) {
  const { copied, copy } = useCopy(text);
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-primary p-1 pl-4">
      <pre className="min-w-0 py-2 font-mono text-sm tracking-normal wrap-anywhere whitespace-pre-wrap">{text}</pre>
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-primary outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {copied ? <CheckIcon className="size-5" aria-hidden="true" /> : <CopyIcon className="size-5" aria-hidden="true" />}
        <span aria-live="polite" className="max-sm:sr-only">
          {copied ? 'コピーしました' : 'コピー'}
        </span>
      </button>
    </div>
  );
}
