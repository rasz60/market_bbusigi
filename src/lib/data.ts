import type { PriceData, Prefs } from './types';
import regionsJson from '../config/regions.json';
import categoriesJson from '../config/categories.json';

/**
 * 가격 데이터 주소. GitHub Actions가 매일 갱신해서 GitHub Pages에 올리는 파일이에요.
 * - VITE_DATA_URL을 주면 그 주소를 써요.
 * - 운영 빌드(미니앱 번들 포함)에서 빠뜨려도 Pages 주소를 써요. 번들 안 파일은 배포 전까지 갱신되지 않아서
 *   빠뜨리면 예전·예시 데이터가 계속 보이는 사고가 나기 때문이에요.
 * - 개발 서버에서는 public/data/prices.json(예시 데이터)을 써요.
 */
const PAGES_DATA_URL = 'https://rasz60.github.io/market_bbusigi/data/prices.json';
const DATA_URL = import.meta.env.VITE_DATA_URL || (import.meta.env.PROD ? PAGES_DATA_URL : './data/prices.json');

export interface Region {
  code: string;
  name: string;
  group: string;
  sido: string;
  lat?: number;
  lng?: number;
  /** 시·도 단위 코드: 조사 품목이 7개뿐이라 선택지·비교에서 빼요 */
  aggregate?: boolean;
  /** aggregate 지역을 예전에 고른 사용자를 옮길 지역 */
  replacedBy?: string;
}
const ALL_REGIONS = regionsJson.regions as Region[];
/** 앱에서 고르고 비교하는 지역 (시·도 단위 코드 제외) */
export const REGIONS = ALL_REGIONS.filter((r) => !r.aggregate);
/** 저장된 지역 코드를 지금 쓰는 지역으로 바꿔요 (시·도 단위 → 대표 도시) */
const resolveRegion = (code: string | undefined) => {
  const r = ALL_REGIONS.find((x) => x.code === code);
  if (!r) return undefined;
  return r.aggregate ? r.replacedBy : r.code;
};
export const SIDO_ORDER = regionsJson.sidoOrder;
export const regionsInSido = (sido: string) => REGIONS.filter((r) => r.sido === sido);
export const sidoOf = (code: string) => ALL_REGIONS.find((r) => r.code === code)?.sido ?? '';
export const REGION_GROUPS = regionsJson.groups as Record<string, string>;
export const CATEGORIES = categoriesJson.categories;

export const regionName = (code: string) => ALL_REGIONS.find((r) => r.code === code)?.name ?? code;
export const categoryOf = (code: string) => CATEGORIES.find((c) => c.code === code);

export function nearbyRegions(code: string): string[] {
  const group = REGIONS.find((r) => r.code === code)?.group;
  if (!group || group === 'online') return [code];
  return REGIONS.filter((r) => r.group === group).map((r) => r.code);
}

/** 지역의 해당 품목 최근 조사 가격 (가장 마지막으로 값이 있는 날) */
export function latestPrice(data: PriceData, region: string, itemId: string): number | null {
  const arr = data.series[region]?.[itemId];
  if (!arr) return null;
  for (let i = arr.length - 1; i >= 0; i--) if (arr[i] !== null) return arr[i];
  return null;
}

/** ‘서울’, ‘경기 수원’처럼 시·도를 붙인 이름 */
export const regionFullName = (code: string) =>
  sidoOf(code) === regionName(code) ? regionName(code) : `${sidoOf(code)} ${regionName(code)}`;

/** 최근 소매 조사 자료가 하나도 없는 지역 코드 */
export function regionsWithoutData(data: PriceData | null): Set<string> {
  if (!data) return new Set();
  return new Set(REGIONS.map((r) => r.code).filter((c) => !data.series[c] || Object.keys(data.series[c]).length === 0));
}

/** 지금 설정(지역·기준)으로 보여줄 조사 자료가 있는지 */
export function scopeHasData(data: PriceData, prefs: Prefs): boolean {
  if (prefs.mode === 'lowest') return true;
  const codes = prefs.mode === 'region' ? [prefs.region] : nearbyRegions(prefs.region);
  const none = regionsWithoutData(data);
  return codes.some((c) => !none.has(c));
}

/** 저장된 설정이 지금 앱 구성과 맞는지 확인하고, 맞지 않는 값은 걸러내요. */
export function sanitizePrefs(raw: unknown): Prefs | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<Prefs>;
  const region = resolveRegion(p.region);
  if (!region) return null;
  const categories = (p.categories ?? []).filter((c) => CATEGORIES.some((x) => x.code === c));
  if (categories.length === 0) return null;
  const mode = p.mode === 'nearby' || p.mode === 'lowest' ? p.mode : 'region';
  const home = resolveRegion(p.home);
  return { region, categories, mode, home, compareHome: !!home && !!p.compareHome };
}

export async function loadPriceData(): Promise<PriceData> {
  const res = await fetch(DATA_URL, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`가격 데이터를 불러오지 못했어요 (${res.status})`);
  return res.json();
}
