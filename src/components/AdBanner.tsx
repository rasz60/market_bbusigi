import { useEffect, useRef, useState } from 'react';
import { attachBanner } from '../lib/ads';
import { isInToss } from '../lib/env';

/**
 * 토스애즈 배너 자리.
 * - 토스 앱 안 + 실제 광고 ID: 배너를 붙이고, 광고가 없으면(no fill) 자리를 접어요.
 * - 브라우저 미리보기에서는 점선 자리표시를, 토스 앱 안에서 ID가 아직 'YOUR_...'이면 아무것도 안 보여요.
 */
export function AdBanner({ adGroupId, label }: { adGroupId: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'pending' | 'live' | 'placeholder' | 'hidden'>('pending');

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    if (!ref.current) return;
    attachBanner(adGroupId, ref.current, () => !cancelled && setState('hidden')).then((res) => {
      if (cancelled) {
        if (res) res();
        return;
      }
      if (res) {
        cleanup = res;
        setState('live');
      } else {
        // 토스 앱 밖(브라우저 미리보기)에서는 자리 확인용 박스를, 토스 앱 안에서는 접어요.
        setState(isInToss() ? 'hidden' : 'placeholder');
      }
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [adGroupId]);

  if (state === 'hidden') return null;
  return (
    <div className="ad-slot">
      <div ref={ref} />
      {state === 'placeholder' && <div className="ad-placeholder">광고 · {label}</div>}
    </div>
  );
}
