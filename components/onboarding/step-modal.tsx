import type { ReactNode } from 'react';
import { Modal } from '@/components/modal';
import { DialogTitle } from '@/components/ui/dialog';
import { Title } from '@/components/ui/title';

export const StepModal = ({ title, progress, footer, children }: { title: string; progress?: ReactNode; footer: ReactNode; children: ReactNode }) => (
  <Modal>
    {progress}
    <DialogTitle render={<Title size="h3" as="h2" />} className="border-b p-4 text-xl leading-snug font-semibold sm:px-6 sm:py-5">
      {title}
    </DialogTitle>
    <div className="grid gap-4 overflow-y-auto p-4 sm:p-6">{children}</div>
    <div className="flex justify-between gap-2 border-t px-4 py-3 sm:px-6 sm:py-4">{footer}</div>
  </Modal>
);
