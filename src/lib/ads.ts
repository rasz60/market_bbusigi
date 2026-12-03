import { TossAds, loadFullScreenAd, showFullScreenAd } from '@apps-in-toss/web-framework';
import { AD_CONFIG } from '../config/ads';
import { isInToss } from './env';

const supported = (fn: { isSupported: () => boolean }) => {
  try {
    return isInToss() && fn.isSupported();
  } catch {
    return false;
  }
};

export const isPlaceholderId = (id: string) => id.startsWith('YOUR_');

/* ---------------- 배너 (TossAds) ---------------- */

let initPromise: Promise<boolean> | null = null;

function initTossAds(): Promise<boolean> {
  if (!supported(TossAds.initialize)) return Promise.resolve(false);
  initPromise ??= new Promise((resolve) => {
    TossAds.initialize({
      callbacks: {
        onInitialized: () => resolve(true),
        onInitializationFailed: () => resolve(false),
      },
    });
  });
  return initPromise;
}

/** 배너를 target에 붙이고 정리 함수를 돌려줘요. 붙일 수 없으면 false를 돌려줘요. */
export async function attachBanner(
  adGroupId: string,
  target: HTMLElement,
  onNoFill: () => void,
): Promise<(() => void) | false> {
  if (isPlaceholderId(adGroupId) || !supported(TossAds.attachBanner)) return false;
  if (!(await initTossAds())) return false;
  const { destroy } = TossAds.attachBanner(adGroupId, target, {
    theme: 'light',
    variant: 'card',
    callbacks: {
      onNoFill: () => onNoFill(),
      onAdFailedToRender: () => onNoFill(),
    },
  });
  return destroy;
}

/* ---------------- 전면 광고 ---------------- */

const { adGroupId, everyNthItemOpen, minIntervalMs } = AD_CONFIG.interstitial;
let loaded = false;
let loading = false;
let openCount = 0;
let lastShownAt = 0;

export function preloadInterstitial() {
  if (loaded || loading || !supported(loadFullScreenAd)) return;
  loading = true;
  loadFullScreenAd({
    options: { adGroupId },
    onEvent: (e) => {
      if (e.type === 'loaded') {
        loaded = true;
        loading = false;
      }
    },
    onError: () => {
      loading = false;
    },
  });
}

/**
 * 품목 상세를 열 때 호출해요. 빈도 제한(N번째 열람 + 최소 간격)을 만족할 때만 전면 광고를 보여줘요.
 * 광고가 없거나 지원되지 않으면 아무것도 하지 않아요.
 */
export function maybeShowInterstitialOnItemOpen() {
  openCount++;
  const now = Date.now();
  if (openCount % everyNthItemOpen !== 0 || now - lastShownAt < minIntervalMs) {
    preloadInterstitial();
    return;
  }
  if (!loaded || !supported(showFullScreenAd)) {
    preloadInterstitial();
    return;
  }
  loaded = false;
  lastShownAt = now;
  showFullScreenAd({
    options: { adGroupId },
    onEvent: (e) => {
      if (e.type === 'dismissed' || e.type === 'failedToShow') preloadInterstitial();
    },
    onError: () => preloadInterstitial(),
  });
}
