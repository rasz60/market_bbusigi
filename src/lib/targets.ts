/**
 * 희망가 알림 (1단계: 앱 안 알림)
 * - 희망가는 로그인 없이 기기에 저장해요 (앱인토스 Storage / 브라우저 localStorage).
 * - 가격 단위는 aT 조사 단위(예: 사과 10개)로 고정해요.
 * - 품목·가격과 함께 지역을 저장하고, 그 지역의 최근 조사 가격과 비교해요.
 * - 도달하면 한 번만 알리고(alerted), 가격이 다시 희망가 위로 올라가면 알림 상태를 초기화해요.
 */
export interface PriceTarget {
  itemId: string;
  price: number;
  /** 비교할 지역 코드. 예전 버전에서 저장한 값은 비어 있을 수 있어요(앱에서 관심 지역으로 채워요). */
  region: string;
  createdAt: string;
  /** 이번 도달에 대해 이미 알림을 확인했는지 */
  alerted: boolean;
}

export const TARGETS_KEY = 'targets.v1';
export const MAX_TARGETS = 10;

export function parseTargets(raw: string | null): PriceTarget[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((t) => t && typeof t.itemId === 'string' && Number.isFinite(t.price) && t.price > 0)
      .map((t) => ({ itemId: t.itemId, price: Math.round(t.price), region: typeof t.region === 'string' ? t.region : '', createdAt: String(t.createdAt ?? ''), alerted: !!t.alerted }));
  } catch {
    return [];
  }
}

export const isReached = (target: PriceTarget, price: number | null) => price !== null && price <= target.price;

/** 가격이 희망가 위로 다시 올라간 목표는 알림 상태를 초기화해요. 바뀐 게 없으면 같은 배열을 돌려줘요. */
export function resetRisen(targets: PriceTarget[], priceOf: (t: PriceTarget) => number | null): PriceTarget[] {
  let changed = false;
  const next = targets.map((t) => {
    const price = priceOf(t);
    if (t.alerted && price !== null && price > t.price) {
      changed = true;
      return { ...t, alerted: false };
    }
    return t;
  });
  return changed ? next : targets;
}
