import type { Item, PriceData, Prefs } from './types';
import { REGIONS, nearbyRegions } from './data';

/** '전국(축산부류한정)' 같은 특수 코드는 비교 대상에서 빼요. */
const comparableRegions = () => REGIONS.map((r) => r.code);

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const nonNull = (xs: (number | null)[]) => xs.filter((x): x is number => x !== null);

/** 여러 지역 시계열을 날짜별로 합쳐요 (평균 또는 최솟값). */
function combine(
  data: PriceData,
  regionCodes: string[],
  itemId: string,
  how: 'avg' | 'min',
): { values: (number | null)[]; cheapest: (string | null)[] } {
  const values: (number | null)[] = [];
  const cheapest: (string | null)[] = [];
  data.dates.forEach((_, i) => {
    let best: number | null = null;
    let bestRegion: string | null = null;
    const vals: number[] = [];
    for (const code of regionCodes) {
      const v = data.series[code]?.[itemId]?.[i];
      if (v === null || v === undefined) continue;
      vals.push(v);
      if (best === null || v < best) {
        best = v;
        bestRegion = code;
      }
    }
    values.push(how === 'min' ? best : mean(vals));
    cheapest.push(bestRegion);
  });
  return { values, cheapest };
}

/** 선택한 보기 기준에 맞춘 품목 시계열 */
export function scopedSeries(data: PriceData, prefs: Prefs, itemId: string) {
  if (prefs.mode === 'region') {
    return { values: data.series[prefs.region]?.[itemId] ?? data.dates.map(() => null), cheapest: [] };
  }
  if (prefs.mode === 'nearby') return combine(data, nearbyRegions(prefs.region), itemId, 'avg');
  return combine(data, comparableRegions(), itemId, 'min');
}

/** 최근 7일 vs 그 전 7일 구간 (데이터의 마지막 조사일 기준) */
export function weekWindows(dates: string[]) {
  const last = dates[dates.length - 1];
  const lastT = Date.parse(last);
  const day = 86400000;
  const thisIdx: number[] = [];
  const prevIdx: number[] = [];
  dates.forEach((d, i) => {
    const diff = (lastT - Date.parse(d)) / day;
    if (diff < 7) thisIdx.push(i);
    else if (diff < 14) prevIdx.push(i);
  });
  const thisStart = dates[thisIdx[0]] ?? last;
  return { thisIdx, prevIdx, thisStart, last };
}

export interface ItemStat {
  item: Item;
  latest: number | null;
  latestRegion: string | null;
  thisAvg: number | null;
  prevAvg: number | null;
  change: number | null;
  /** 최근가가 기간 전체 평균보다 몇 % 높은지 */
  vsPeriod: number | null;
  values: (number | null)[];
}

export function itemStat(data: PriceData, prefs: Prefs, item: Item): ItemStat {
  const { values, cheapest } = scopedSeries(data, prefs, item.id);
  const { thisIdx, prevIdx } = weekWindows(data.dates);
  const thisAvg = mean(nonNull(thisIdx.map((i) => values[i])));
  const prevAvg = mean(nonNull(prevIdx.map((i) => values[i])));
  let latest: number | null = null;
  let latestRegion: string | null = null;
  for (let i = values.length - 1; i >= 0; i--) {
    if (values[i] !== null) {
      latest = values[i];
      latestRegion = cheapest[i] ?? null;
      break;
    }
  }
  const periodAvg = mean(nonNull(values));
  return {
    item,
    latest,
    latestRegion,
    thisAvg,
    prevAvg,
    change: thisAvg !== null && prevAvg ? ((thisAvg - prevAvg) / prevAvg) * 100 : null,
    vsPeriod: latest !== null && periodAvg ? ((latest - periodAvg) / periodAvg) * 100 : null,
    values,
  };
}

export function allStats(data: PriceData, prefs: Prefs, categories = prefs.categories) {
  return data.items
    .filter((it) => categories.includes(it.category))
    .map((it) => itemStat(data, prefs, it))
    .filter((s) => s.latest !== null);
}

export function categoryChange(stats: ItemStat[], category?: string) {
  const xs = stats.filter((s) => !category || s.item.category === category).map((s) => s.change);
  return mean(nonNull(xs));
}

/** 부류별 가격 지수 추이 (구간 첫 값 = 100) */
export function categoryIndexSeries(stats: ItemStat[], category: string, fromIdx: number) {
  const rel = stats
    .filter((s) => s.item.category === category)
    .map((s) => {
      const slice = s.values.slice(fromIdx);
      const base = slice.find((v) => v !== null);
      return base ? slice.map((v) => (v === null ? null : (v / base) * 100)) : null;
    })
    .filter((x): x is (number | null)[] => x !== null);
  const len = rel[0]?.length ?? 0;
  return Array.from({ length: len }, (_, i) => mean(nonNull(rel.map((r) => r[i]))));
}

export interface RegionRank {
  code: string;
  /** 전국 평균 = 100 으로 환산한 이번 주 가격 수준 */
  index: number;
  change: number | null;
}

/** 지역별 가격 수준. 각 품목의 이번 주 평균을 전국 평균으로 나눠 평균낸 값이에요. */
export function regionRanking(data: PriceData, categories: string[]): RegionRank[] {
  const { thisIdx, prevIdx } = weekWindows(data.dates);
  const items = data.items.filter((it) => categories.includes(it.category));
  const regionCodes = comparableRegions().filter((c) => data.series[c]);

  const weekAvg = (code: string, id: string, idx: number[]) =>
    mean(nonNull(idx.map((i) => data.series[code]?.[id]?.[i] ?? null)));

  const national = new Map<string, number>();
  for (const it of items) {
    const m = mean(nonNull(regionCodes.map((c) => weekAvg(c, it.id, thisIdx))));
    if (m) national.set(it.id, m);
  }

  return regionCodes
    .map((code) => {
      const ratios: number[] = [];
      const changes: number[] = [];
      for (const it of items) {
        const nat = national.get(it.id);
        const cur = weekAvg(code, it.id, thisIdx);
        const prev = weekAvg(code, it.id, prevIdx);
        if (nat && cur) ratios.push((cur / nat) * 100);
        if (cur && prev) changes.push(((cur - prev) / prev) * 100);
      }
      const index = mean(ratios);
      return index === null ? null : { code, index, change: mean(changes) };
    })
    .filter((x): x is RegionRank => x !== null)
    .sort((a, b) => a.index - b.index);
}
