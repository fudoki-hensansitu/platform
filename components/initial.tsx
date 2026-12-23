import { cn } from '@/lib/utils';

export const Initial = ({ name, className }: { name: string; className?: string }) => (
  <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-base font-medium text-secondary-foreground', className)} aria-hidden="true">
    {Array.from(name)[0]?.toUpperCase()}
  </span>
);
