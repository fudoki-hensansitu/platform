import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import type { ReactNode } from 'react';
import { DialogOverlay, DialogPortal, DialogTitle } from '@/components/ui/dialog';
import { Title } from '@/components/ui/title';
import { cn } from '@/lib/utils';

export function Modal({ title, progress, footer, className, children }: { title: string; progress?: ReactNode; footer?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <DialogPortal>
      <DialogOverlay className="bg-background/70 backdrop-blur-[3px]" />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className={cn(
          'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-160 -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-lg outline-none motion-safe:data-open:animate-in motion-safe:data-open:fade-in-0 motion-safe:data-closed:animate-out motion-safe:data-closed:fade-out-0',
          className,
        )}
      >
        {progress}
        <DialogTitle render={<Title size="h3" as="h2" />} className="border-b p-4 text-xl leading-snug font-semibold sm:px-6 sm:py-5">
          {title}
        </DialogTitle>
        <div className="grid gap-4 overflow-y-auto p-4 sm:p-6">{children}</div>
        {footer && <div className="flex justify-between gap-2 border-t px-4 py-3 sm:px-6 sm:py-4">{footer}</div>}
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
}
