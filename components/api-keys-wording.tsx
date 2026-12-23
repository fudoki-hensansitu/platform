import { internal_IntlContext as IntlContext } from '@workos-inc/widgets';
import { useContext, useMemo, type PointerEvent, type ReactNode } from 'react';
import { CLOSE, WORDING } from './api-keys-messages';

// 作成した直後の「閉じる」は widget の CopyButton で、押すとキーのコピーも走る
function closeWithoutCopying(event: PointerEvent) {
  if (event.target instanceof Element && event.target.closest('button')?.textContent === CLOSE) event.stopPropagation();
}

export function ApiKeysWording({ children }: { children: ReactNode }) {
  const intl = useContext(IntlContext);
  const value = useMemo(() => {
    if (!intl) return null;
    const formatMessage = ((descriptor, values) => WORDING[descriptor.id] ?? intl.formatMessage(descriptor, values)) as typeof intl.formatMessage;
    return { ...intl, formatMessage };
  }, [intl]);
  return (
    <IntlContext.Provider value={value}>
      <div onPointerUpCapture={closeWithoutCopying}>{children}</div>
    </IntlContext.Provider>
  );
}
