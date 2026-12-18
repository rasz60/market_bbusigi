import { TossAds, isMinVersionSupported, loadFullScreenAd, showFullScreenAd } from '@apps-in-toss/web-framework';
import { AD_CONFIG } from '../config/ads';
import { isInToss } from './env';

type Version = `${number}.${number}.${number}`;

/**
 * 토스 앱 최소 버전 (공식 문서 기준)
 * - 배너(TossAds.attachBanner): 5.241.0 이상. 미만에서는 빈 화면이 보일 수 있어 아예 호출하지 않아요
 * - 전면/보상형(loadFullScreenAd): 5.227.0 이상 (isSupported로도 한 번 더 확인)
 */
export const MIN_VERSION = { banner: '5.241.0', fullScreen: '5.227.0' } as const satisfies Record<string, Version>;

const versionOk = (v: Version) => {
  try {
    return isMinVersionSupported({ android: v, ios: v });
  } catch {
    return false;
  }
};

const supported = (fn: { isSupported: () => boolean }, minVersion: Version) => {
  try {
    return isInToss() && versionOk(minVersion) && fn.isSupported();
  } catch {
    return false;
  }
};

export const isPlaceholderId = (id: string) => id.startsWith('YOUR_');

/* ---------------- 배너 (TossAds) ---------------- */

let initPromise: Promise<boolean> | null = null;

/** 응답이 없을 때 기다리는 최대 시간. 넘기면 광고 자리를 접어요. */
const INIT_TIMEOUT_MS = 5_000;
const RENDER_TIMEOUT_MS = 8_000;

function initTossAds(): Promise<boolean> {
  if (!supported(TossAds.initialize, MIN_VERSION.banner)) return Promise.resolve(false);
  initPromise ??= new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(false), INIT_TIMEOUT_MS);
    const done = (ok: boolean) => {
      clearTimeout(timer);
      resolve(ok);
    };
    try {
      TossAds.initialize({
        callbacks: {
          onInitialized: () => done(true),
          onInitializationFailed: () => done(false),
        },
      });
    } catch {
      done(false);
    }
  }).then((ok) => {
    // 실패했으면 다음 화면에서 한 번 더 시도할 수 있게 비워둬요
    if (!ok) initPromise = null;
    return ok;
  });
  return initPromise;
}

/**
 * 배너를 target에 붙이고 정리 함수를 돌려줘요. 붙일 수 없으면 false를 돌려줘요.
 * 실제로 그려지면 onRendered, 못 그리면(재고 없음·오류·정책상 차단·응답 없음) onFail을 한 번 불러요.
 * 어떤 경우에도 예외를 밖으로 던지지 않아요.
 */
export async function attachBanner(
  adGroupId: string,
  target: HTMLElement,
  { onRendered, onFail }: { onRendered: () => void; onFail: () => void },
): Promise<(() => void) | false> {
  try {
    if (isPlaceholderId(adGroupId) || !supported(TossAds.attachBanner, MIN_VERSION.banner)) return false;
    if (!(await initTossAds())) return false;
    let settled = false;
    const fail = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      onFail();
    };
    const timer = setTimeout(fail, RENDER_TIMEOUT_MS);
    const { destroy } = TossAds.attachBanner(adGroupId, target, {
      theme: 'light',
      variant: 'card',
      callbacks: {
        onAdRendered: () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          onRendered();
        },
        onNoFill: fail,
        onAdFailedToRender: fail,
      },
    });
    return () => {
      clearTimeout(timer);
      try {
        destroy();
      } catch {
        /* 이미 정리됨 */
      }
    };
  } catch {
    return false;
  }
}

/* ---------------- 전면 광고 ---------------- */

const { enabled, adGroupId, everyNthItemOpen, minIntervalMs } = AD_CONFIG.interstitial;
let loaded = false;
let loading = false;
let openCount = 0;
let lastShownAt = 0;

export function preloadInterstitial() {
  if (!enabled || loaded || loading || !supported(loadFullScreenAd, MIN_VERSION.fullScreen)) return;
  loading = true;
  try {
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
  } catch {
    loading = false;
  }
}

/**
 * 품목 상세를 열 때 호출해요. 빈도 제한(N번째 열람 + 최소 간격)을 만족할 때만 전면 광고를 보여줘요.
 * 광고가 없거나 지원되지 않으면 아무것도 하지 않아요.
 */
export function maybeShowInterstitialOnItemOpen() {
  try {
    showIfDue();
  } catch {
    /* 광고 문제로 상세 화면이 막히지 않게 */
  }
}

function showIfDue() {
  if (!enabled) return;
  openCount++;
  const now = Date.now();
  if (openCount % everyNthItemOpen !== 0 || now - lastShownAt < minIntervalMs) {
    preloadInterstitial();
    return;
  }
  if (!loaded || !supported(showFullScreenAd, MIN_VERSION.fullScreen)) {
    preloadInterstitial();
    return;
  }
  loaded = false;
  lastShownAt = now;
  try {
    showFullScreenAd({
      options: { adGroupId },
      onEvent: (e) => {
        if (e.type === 'dismissed' || e.type === 'failedToShow') preloadInterstitial();
      },
      onError: () => preloadInterstitial(),
    });
  } catch {
    /* 광고를 못 띄워도 화면 이동은 그대로 */
  }
}
