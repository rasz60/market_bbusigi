import { Notification, User } from '@apps-in-toss/web-framework';
import pushConfig from '../config/push.json';
import { isInToss } from './env';
import { appStorage } from './storage';
import type { PriceTarget } from './targets';

/**
 * 희망가 토스 알림 (2단계)
 * - 토스 알림 동의를 한 사용자만 희망가를 서버(Supabase)에 저장해요. 사용자 구분은 토스 익명 키(getAnonymousKey)로 해요.
 * - 발송은 GitHub Actions가 가격 수집 직후 해요 (scripts/notify.mjs).
 * - 콘솔 템플릿 코드가 없거나 토스 앱 밖이면 이 기능은 꺼지고, 앱 안 알림(홈 카드)만 동작해요.
 */
export const PUSH_KEY = 'push.v1';
export type PushState = 'agreed' | 'off';

export const pushAvailable = () => isInToss() && !!pushConfig.templateCode;

let anonKeyCache: string | null = null;
async function anonKey(): Promise<string> {
  if (anonKeyCache) return anonKeyCache;
  const res = await User.getAnonymousKey();
  if (!res || res.type !== 'HASH' || !res.hash) throw new Error('익명 키를 가져오지 못했어요');
  anonKeyCache = res.hash;
  return res.hash;
}

async function rpc(fn: string, body: unknown) {
  const res = await fetch(`${pushConfig.supabaseUrl}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: pushConfig.supabaseAnonKey,
      Authorization: `Bearer ${pushConfig.supabaseAnonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`서버 저장 실패 (${res.status})`);
}

/** 토스 알림 동의 창을 띄워요. 이미 동의했으면 바로 true. */
export function requestPushAgreement(): Promise<boolean> {
  return new Promise((resolve) => {
    if (!pushAvailable() || !Notification.requestAgreement.isSupported()) return resolve(false);
    let cleanup: (() => void) | undefined;
    const done = (ok: boolean) => {
      cleanup?.();
      resolve(ok);
    };
    try {
      cleanup = Notification.requestAgreement({
        options: { templateCode: pushConfig.templateCode },
        onEvent: ({ type }) => done(type === 'newAgreement' || type === 'alreadyAgreed'),
        onError: () => done(false),
      });
    } catch {
      done(false);
    }
  });
}

export const loadPushState = async (): Promise<PushState | null> => {
  const v = await appStorage.get(PUSH_KEY);
  return v === 'agreed' || v === 'off' ? v : null;
};
export const savePushState = (s: PushState) => appStorage.set(PUSH_KEY, s);

/** 희망가 목록을 서버와 맞춰요 (동의한 사용자만 호출). */
export async function syncTargetsToServer(targets: PriceTarget[]) {
  const key = await anonKey();
  await rpc('sync_price_targets', {
    p_anon_key: key,
    p_targets: targets.map((t) => ({ itemId: t.itemId, region: t.region, price: t.price, alerted: t.alerted })),
  });
}

/** 알림을 끄면 서버에 저장된 희망가를 모두 지워요. */
export async function clearServerTargets() {
  const key = await anonKey();
  await rpc('delete_price_targets', { p_anon_key: key });
}
