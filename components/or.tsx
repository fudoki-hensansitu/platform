import type { ReactNode } from 'react';

export const Or = ({ children }: { children: ReactNode }) => (
  <div className="flex items-center gap-4 text-sm text-muted-foreground">
    <span className="h-px flex-1 bg-border" />
    {children}
    <span className="h-px flex-1 bg-border" />
  </div>
);
