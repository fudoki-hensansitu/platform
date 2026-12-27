import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import type { ReactNode } from 'react';
import { DialogOverlay, DialogPortal } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export const Modal = ({ className, children }: { className?: string; children: ReactNode }) => (
  <DialogPortal>
    <DialogOverlay className="bg-background/70 backdrop-blur-[3px]" />
    <DialogPrimitive.Popup
      data-slot="dialog-content"
      className={cn(
        'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-160 -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-lg outline-none motion-safe:data-open:animate-in motion-safe:data-open:fade-in-0 motion-safe:data-closed:animate-out motion-safe:data-closed:fade-out-0',
        className,
      )}
    >
      {children}
    </DialogPrimitive.Popup>
  </DialogPortal>
);
