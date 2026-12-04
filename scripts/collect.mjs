#!/usr/bin/env node
/**
 * 공공데이터포털 "한국농수산식품유통공사_지역별 품목별 도,소매 가격정보" API에서
 * 최근 N일 소매가격을 받아 앱이 읽는 JSON(prices.json)으로 저장해요.
 *
 * 사용법:
 *   DATA_GO_KR_KEY=발급받은_일반인증키 node scripts/collect.mjs [--days 35] [--out public/data/prices.json]
 *
 * 인증키는 절대 앱(프론트엔드) 코드에 넣지 마세요. 이 스크립트는 서버/예약 실행 환경에서만 돌려요.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ENDPOINT = 'https://apis.data.go.kr/B552845/perRegion/price';
const RETAIL = '01'; // 구분코드: 01 소매
const PREFERRED_GRADE = '04'; // 등급코드: 04 상품

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, arr) => {
    if (cur.startsWith('--')) acc.push([cur.slice(2), arr[i + 1]]);
    return acc;
  }, []),
);
const DAYS = Number(args.days ?? 35);
const OUT = resolve(ROOT, args.out ?? 'public/data/prices.json');
const KEY = process.env.DATA_GO_KR_KEY;

if (!KEY) {
  console.error('DATA_GO_KR_KEY 환경변수에 공공데이터포털 인증키를 넣어주세요.');
  process.exit(1);
}

const { regions } = JSON.parse(await readFile(resolve(ROOT, 'src/config/regions.json'), 'utf8'));
const { categories, excludeItems } = JSON.parse(
  await readFile(resolve(ROOT, 'src/config/categories.json'), 'utf8'),
);
const categoryCodes = new Set(categories.map((c) => c.code));
const excluded = new Set(excludeItems);

const ymd = (d) => d.toISOString().slice(0, 10).replaceAll('-', '');
const iso = (s) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
const toNumber = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(String(v).replaceAll(',', ''));
  return Number.isFinite(n) && n > 0 ? n : null;
};

const end = new Date();
const start = new Date(end.getTime() - (DAYS - 1) * 86400000);

async function fetchPage(sggCd, pageNo, { anyType = false } = {}) {
  const params = new URLSearchParams({
    serviceKey: KEY,
    returnType: 'JSON',
    pageNo: String(pageNo),
    numOfRows: '1000',
    'cond[exmn_ymd::GTE]': ymd(start),
    'cond[exmn_ymd::LTE]': ymd(end),
    'cond[se_cd::EQ]': RETAIL,
    'cond[sgg_cd::EQ]': sggCd,
  });
  if (anyType) params.delete('cond[se_cd::EQ]');
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`${ENDPOINT}?${params}`, { headers: { Accept: '*/*' } });
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
      // 게이트웨이 오류는 { OpenAPI_ServiceResponse: { cmmMsgHeader: {...} } } 형태(XML일 수도 있음)로 와요.
      if (text.includes('OpenAPI_ServiceResponse') || text.includes('cmmMsgHeader')) {
        throw new Error(`공공데이터포털 게이트웨이 오류: ${text.slice(0, 300)}`);
      }
      const json = JSON.parse(text);
      if (process.env.DEBUG_API) console.log(text.slice(0, 500));
      // 공공데이터포털 응답은 보통 { response: { header, body } } 형태지만, 혹시 몰라 둘 다 처리해요.
      const root = json.response ?? json;
      const code = root.header?.resultCode;
      if (code && code !== '00' && code !== '0') {
        throw new Error(`API 오류 ${code}: ${root.header?.resultMsg}`);
      }
      const body = root.body ?? {};
      let items = body.items?.item ?? body.items ?? [];
      if (!Array.isArray(items)) items = [items];
      return { items, totalCount: Number(body.totalCount ?? items.length) };
    } catch (err) {
      if (attempt === 3) throw err;
      // 게이트웨이 오류(04 등)는 잠시 뒤 재시도하면 풀리는 경우가 있어요.
      await new Promise((r) => setTimeout(r, 8000 * attempt));
    }
  }
}

async function fetchRegion(sggCd) {
  const rows = [];
  let pageNo = 1;
  for (;;) {
    const { items, totalCount } = await fetchPage(sggCd, pageNo);
    rows.push(...items);
    if (rows.length >= totalCount || items.length === 0) break;
    pageNo++;
  }
  return rows;
}

const allRows = [];
let loggedSample = false;
for (const r of regions) {
  process.stdout.write(`${r.name}(${r.code}) 수집 중... `);
  const rows = await fetchRegion(r.code);
  console.log(`${rows.length}건`);
  if (rows.length && !loggedSample) {
    console.log('응답 예시:', JSON.stringify(rows[0]));
    loggedSample = true;
  }
  allRows.push(...rows);
}

// 소매 0건인 지역은 원인을 알 수 있게 구분 조건 없이 한 번 더 조회해서 로그로 남겨요 (데이터에는 넣지 않아요).
const empty = regions.filter((r) => !allRows.some((row) => row.sgg_cd === r.code));
if (empty.length && allRows.length) {
  console.log(`\n소매 0건 지역 ${empty.length}곳: ${empty.map((r) => r.name).join(', ')} → 도·소매 구분 없이 다시 확인해요`);
  for (const r of empty) {
    try {
      const { items, totalCount } = await fetchPage(r.code, 1, { anyType: true });
      const kinds = {};
      let last = '';
      for (const it of items) {
        kinds[it.se_nm ?? it.se_cd] = (kinds[it.se_nm ?? it.se_cd] ?? 0) + 1;
        if ((it.exmn_ymd ?? '') > last) last = it.exmn_ymd;
      }
      console.log(`  ${r.name}(${r.code}): 전체 ${totalCount}건`, totalCount ? `구분 ${JSON.stringify(kinds)} (첫 페이지 기준), 최근 조사일 ${last}` : '— 기간 내 조사 자료 없음');
    } catch (err) {
      console.log(`  ${r.name}(${r.code}): 확인 실패 ${err.message.slice(0, 120)}`);
    }
  }
}

if (allRows.length === 0) {
  console.error('수집된 데이터가 0건이에요. 빈 데이터로 배포하지 않도록 중단해요. (scripts/probe.mjs로 원인을 확인하세요)');
  process.exit(1);
}

// 품목마다 대표 품종·등급 하나를 고릅니다: '상품' 등급 우선, 그다음 데이터가 가장 많은 조합.
const combos = new Map(); // item_cd -> Map(comboKey -> {count, row})
for (const row of allRows) {
  if (!categoryCodes.has(row.ctgry_cd) || excluded.has(row.item_cd)) continue;
  if (toNumber(row.exmn_dd_avg_prc) === null) continue;
  const key = `${row.vrty_cd}|${row.grd_cd}|${row.unit_sz}|${row.unit}`;
  if (!combos.has(row.item_cd)) combos.set(row.item_cd, new Map());
  const m = combos.get(row.item_cd);
  const entry = m.get(key) ?? { count: 0, row };
  entry.count++;
  m.set(key, entry);
}

const items = [];
const comboOf = new Map();
for (const [itemCd, m] of combos) {
  const best = [...m.entries()].sort(([, a], [, b]) => {
    const ga = a.row.grd_cd === PREFERRED_GRADE ? 1 : 0;
    const gb = b.row.grd_cd === PREFERRED_GRADE ? 1 : 0;
    return gb - ga || b.count - a.count;
  })[0];
  const [key, { row }] = best;
  comboOf.set(itemCd, key);
  items.push({
    id: itemCd,
    category: row.ctgry_cd,
    name: row.item_nm,
    variety: row.vrty_nm ?? '',
    grade: row.grd_nm ?? '',
    unit: `${row.unit_sz ?? ''}${row.unit ?? ''}`.trim(),
  });
}
items.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name, 'ko'));

const dateSet = new Set();
for (const row of allRows) if (row.exmn_ymd) dateSet.add(iso(String(row.exmn_ymd)));
const dates = [...dateSet].sort();
const dateIndex = new Map(dates.map((d, i) => [d, i]));

const series = {};
for (const row of allRows) {
  const key = `${row.vrty_cd}|${row.grd_cd}|${row.unit_sz}|${row.unit}`;
  if (comboOf.get(row.item_cd) !== key) continue;
  const price = toNumber(row.exmn_dd_avg_prc);
  if (price === null) continue;
  const idx = dateIndex.get(iso(String(row.exmn_ymd)));
  series[row.sgg_cd] ??= {};
  series[row.sgg_cd][row.item_cd] ??= Array(dates.length).fill(null);
  series[row.sgg_cd][row.item_cd][idx] = price;
}

// 지역별 데이터 현황 (원본에 있던 품목 수 vs 대표 품종·단위로 앱에 반영된 품목 수)
{
  const raw = new Map(); // sgg -> { rows, items:Set, days:Set }
  for (const row of allRows) {
    const r = raw.get(row.sgg_cd) ?? { rows: 0, items: new Set(), days: new Set() };
    r.rows++; r.days.add(row.exmn_ymd);
    if (categoryCodes.has(row.ctgry_cd) && !excluded.has(row.item_cd)) r.items.add(row.item_cd);
    raw.set(row.sgg_cd, r);
  }
  const recent = new Set(dates.slice(-10).map((d) => dateIndex.get(d)));
  console.log('\n지역별 데이터 현황 (원본 행 / 대상 품목 / 앱 반영 품목 / 최근 10조사일 중 가격 있는 품목 / 조사일 수)');
  for (const r of regions) {
    const x = raw.get(r.code);
    if (!x) { console.log(`  ${r.name}(${r.code}): 자료 없음`); continue; }
    const s = series[r.code] ?? {};
    const inApp = Object.keys(s).length;
    const recentItems = Object.values(s).filter((arr) => arr.some((v, i) => v !== null && recent.has(i))).length;
    // 앱에서 빠진 품목: 대상 품목인데 대표 품종·단위 조합이 달라서 빠진 것
    const dropped = [...x.items].filter((id) => !s[id]).length;
    console.log(`  ${r.name}(${r.code}): ${x.rows}행 / ${x.items.size}품목 / ${inApp}품목 (빠짐 ${dropped}) / 최근 ${recentItems}품목 / ${x.days.size}일`);
  }
}

const output = {
  isMock: false,
  source: '한국농수산식품유통공사 지역별 품목별 도·소매 가격정보 (공공데이터포털)',
  updatedAt: new Date().toISOString(),
  dates,
  items,
  series,
};

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(output));
console.log(`저장 완료: ${OUT} (품목 ${items.length}개, 날짜 ${dates.length}일)`);
