import { Accuracy, Device } from '@apps-in-toss/web-framework';
import { REGIONS } from './data';
import { isInToss } from './env';

/**
 * 우리 동네 찾기
 * - 위치는 한 번만 조회하고, 좌표는 저장하지 않아요. 가장 가까운 ‘데이터 제공 지역’ 코드만 저장해요.
 * - 토스 앱 안: 앱인토스 Device.getLocation (권한이 없으면 권한 요청 창을 띄워요)
 * - 브라우저: navigator.geolocation
 */
export type LocateError = 'denied' | 'unavailable' | 'outside';

export class LocateFailure extends Error {
  reason: LocateError;
  constructor(reason: LocateError) {
    super(reason);
    this.reason = reason;
  }
}

export const HOME_LOCATION_NOTICE = '데이터를 제공하는 지역을 기준으로 설정되어 위치가 정확하지 않을 수 있습니다.';

export const LOCATE_ERROR_MSG: Record<LocateError, string> = {
  denied: '위치 권한이 없어서 현재 위치를 확인하지 못했어요. 아래에서 직접 선택해 주세요.',
  unavailable: '현재 위치를 가져오지 못했어요. 아래에서 직접 선택해 주세요.',
  outside: '가까운 조사 지역을 찾지 못했어요. 아래에서 직접 선택해 주세요.',
};

/** 이보다 멀면 국내 조사 지역과 맞지 않는 위치로 봐요 (울릉도→포항 약 140km를 포함하는 정도). */
const MAX_DISTANCE_KM = 200;

async function getCoords(): Promise<{ lat: number; lng: number }> {
  if (isInToss()) {
    const fn = Device.getLocation;
    try {
      if ((await fn.getPermission()) !== 'allowed' && (await fn.openPermissionDialog()) !== 'allowed') {
        throw new LocateFailure('denied');
      }
      const loc = await fn({ accuracy: Accuracy.Balanced });
      return { lat: loc.coords.latitude, lng: loc.coords.longitude };
    } catch (err) {
      if (err instanceof LocateFailure) throw err;
      if (err instanceof Error && /permission/i.test(err.name + err.constructor.name)) throw new LocateFailure('denied');
      throw new LocateFailure('unavailable');
    }
  }
  if (!('geolocation' in navigator)) throw new LocateFailure('unavailable');
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => reject(new LocateFailure(e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable')),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    ),
  );
}

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** 좌표에서 가장 가까운 조사 지역 (자료가 없는 지역은 빼요) */
export function nearestRegion(pos: { lat: number; lng: number }, exclude: Set<string>): string | null {
  let best: { code: string; km: number } | null = null;
  for (const r of REGIONS as { code: string; lat?: number; lng?: number }[]) {
    if (r.lat === undefined || r.lng === undefined || exclude.has(r.code)) continue;
    const km = distanceKm(pos, { lat: r.lat, lng: r.lng });
    if (!best || km < best.km) best = { code: r.code, km };
  }
  return best && best.km <= MAX_DISTANCE_KM ? best.code : null;
}

/** 현재 위치로 우리 동네(데이터 제공 지역)를 찾아요. */
export async function locateHome(exclude: Set<string>): Promise<string> {
  const pos = await getCoords();
  const code = nearestRegion(pos, exclude);
  if (!code) throw new LocateFailure('outside');
  return code;
}
