import { useCallback, useEffect, useRef, useState } from 'react';
import {
  clearServerTargets, loadPushState, pushAvailable, requestPushAgreement, savePushState, syncTargetsToServer, type PushState,
} from './push';
import type { PriceTarget } from './targets';

/** 토스 알림 동의 상태와 희망가 서버 동기화 */
export function usePush(targets: PriceTarget[], ready: boolean) {
  const available = pushAvailable();
  const [state, setState] = useState<PushState | null | undefined>(undefined); // undefined = 확인 중, null = 아직 안 물어봄
  const lastSynced = useRef<string | null>(null);

  useEffect(() => {
    if (!available) return;
    loadPushState().then(setState).catch(() => setState(null));
  }, [available]);

  // 동의한 사용자는 희망가가 바뀔 때마다 서버와 맞춰요 (같은 내용이면 다시 보내지 않아요).
  useEffect(() => {
    if (!available || !ready || state !== 'agreed') return;
    const body = JSON.stringify(targets);
    if (body === lastSynced.current) return;
    const timer = setTimeout(() => {
      syncTargetsToServer(targets)
        .then(() => { lastSynced.current = body; })
        .catch(() => { /* 다음 변경이나 다음 실행 때 다시 시도해요 */ });
    }, 800);
    return () => clearTimeout(timer);
  }, [available, ready, state, targets]);

  /** 희망가를 처음 저장할 때 한 번 물어봐요. 결과: 새로 동의했으면 true */
  const askOnFirstTarget = useCallback(async () => {
    if (!available || state !== null) return false;
    const ok = await requestPushAgreement();
    const next: PushState = ok ? 'agreed' : 'off';
    setState(next);
    savePushState(next);
    return ok;
  }, [available, state]);

  /** 설정의 스위치 */
  const setEnabled = useCallback(async (on: boolean) => {
    if (!available) return false;
    if (on) {
      const ok = await requestPushAgreement();
      if (ok) {
        lastSynced.current = null;
        setState('agreed');
        savePushState('agreed');
      }
      return ok;
    }
    setState('off');
    savePushState('off');
    lastSynced.current = null;
    await clearServerTargets().catch(() => undefined);
    return true;
  }, [available]);

  return { available, enabled: state === 'agreed', askOnFirstTarget, setEnabled };
}
