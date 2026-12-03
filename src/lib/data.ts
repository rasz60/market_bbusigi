import type { PriceData } from './types';
import regionsJson from '../config/regions.json';
import categoriesJson from '../config/categories.json';

/**
 * 가격 데이터 주소. 운영에서는 수집 스크립트가 매일 올리는 주소(예: CDN)를
 * .env 파일의 VITE_DATA_URL로 지정하세요. 미니앱 번들에 넣은 파일은 배포 전까지 갱신되지 않아요.
 */
const DATA_URL = import.meta.env.VITE_DATA_URL || './data/prices.json';

export const REGIONS = regionsJson.regions;
export const REGION_GROUPS = regionsJson.groups as Record<string, string>;
export const CATEGORIES = categoriesJson.categories;

export const regionName = (code: string) => REGIONS.find((r) => r.code === code)?.name ?? code;
export const categoryOf = (code: string) => CATEGORIES.find((c) => c.code === code);

export function nearbyRegions(code: string): string[] {
  const group = REGIONS.find((r) => r.code === code)?.group;
  if (!group || group === 'online') return [code];
  return REGIONS.filter((r) => r.group === group).map((r) => r.code);
}

export async function loadPriceData(): Promise<PriceData> {
  const res = await fetch(DATA_URL, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`가격 데이터를 불러오지 못했어요 (${res.status})`);
  return res.json();
}
