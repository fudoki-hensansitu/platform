import { internal_IntlContext as IntlContext } from '@workos-inc/widgets';
import { useContext, useMemo, type PointerEvent, type ReactNode } from 'react';

const CLOSE = '閉じる';

const WORDING: Record<string, string> = {
  eTEzjH: '作成',
  vq5724: '作成',
  H5k7GB: 'キー',
  RIBfYe: '操作',
  ss7FVU: 'キーはまだありません',
  GIVnks: '',
  cKitHb: '見つかりません',
  KZIJPP: '失効させる',
  eUFRNS: 'キーを作成',
  moyvr4: '',
  d4BNWL: '作成',
  '0LyBVd': '作成できませんでした。',
  'sy+2x7': '閉じると、このキーはもう表示できません。',
  ViYtvQ: CLOSE,
  dqU4kt: '詳細',
  pIxXuW: '有効期限を編集',
  '48Q0bX': '期限が切れると使えなくなります。',
  aLj8zz: '期限が切れると使えなくなります。',
  ge66Rv: '有効期限を変えられませんでした。',
  e18ZsK: '失効させますか',
  GLPUiU: '最長 5 分で使えなくなります。',
  PTbRJT: '元に戻せません。',
  KSosDD: '失効させる',
  edrdLd: '失効させられませんでした。',
  '5QzKdW': 'キーを読み込めませんでした',
  '63rRud': '時間をおいて頁を読み込み直してください。',
  't+CDVJ': '時間をおいて頁を読み込み直してください。',
};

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
