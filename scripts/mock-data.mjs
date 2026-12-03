#!/usr/bin/env node
/**
 * 개발·시안용 예시 데이터를 만들어요. 실제 가격이 아니에요.
 * 결과 JSON에 isMock: true가 들어가고, 앱 상단에 "예시 데이터" 표시가 나와요.
 *
 *   node scripts/mock-data.mjs
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'public/data/prices.json');
const DAYS = 35;

const { regions } = JSON.parse(await readFile(resolve(ROOT, 'src/config/regions.json'), 'utf8'));

// [품목코드, 부류코드, 품목명, 품종, 단위, 기준가격(예시), 주간 추세]
const ITEMS = [
  ['211', '200', '배추', '가을', '1포기', 3800, -0.02],
  ['212', '200', '양배추', '', '1포기', 4200, -0.01],
  ['214', '200', '상추', '청', '100g', 1150, -0.015],
  ['223', '200', '오이', '가시계통', '10개', 11000, 0.01],
  ['231', '200', '무', '가을', '1개', 2400, -0.01],
  ['232', '200', '당근', '', '1kg', 4300, -0.005],
  ['245', '200', '양파', '', '1kg', 2900, -0.012],
  ['246', '200', '파', '대파', '1kg', 3500, 0.004],
  ['152', '100', '감자', '수미(노지)', '100g', 420, 0.002],
  ['111', '100', '쌀', '20kg', '20kg', 62000, 0.001],
  ['411', '400', '사과', '후지', '10개', 26000, 0.012],
  ['412', '400', '배', '신고', '10개', 38000, 0.008],
  ['415', '400', '감귤', '노지', '10개', 4200, 0.006],
  ['418', '400', '바나나', '수입', '100g', 330, 0.003],
  ['514', '500', '돼지고기', '삼겹살', '100g', 2700, 0.004],
  ['512', '500', '쇠고기', '한우 등심', '100g', 11500, 0.003],
  ['515', '500', '닭고기', '육계', '1kg', 6200, 0.002],
  ['516', '500', '계란', '특란', '30구', 6700, 0.006],
  ['611', '600', '고등어', '국산(냉장)', '1마리', 4300, 0.003],
  ['613', '600', '갈치', '국산(냉장)', '1마리', 12500, -0.004],
  ['619', '600', '물오징어', '국산(냉장)', '1마리', 5600, 0.005],
  ['317', '300', '새송이버섯', '', '100g', 640, -0.003],
  ['316', '300', '팽이버섯', '', '150g', 520, 0.001],
];

// 재현 가능한 의사난수
let seed = 20261203;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);

const end = new Date('2026-12-03T00:00:00Z');
const dates = [];
for (let i = DAYS - 1; i >= 0; i--) {
  const d = new Date(end.getTime() - i * 86400000);
  const dow = d.getUTCDay();
  if (dow === 0 || dow === 6) continue; // 주말 제외(조사가 없는 날 예시)
  dates.push(d.toISOString().slice(0, 10));
}

const series = {};
for (const r of regions) {
  const regionBias = 0.92 + rand() * 0.16;
  series[r.code] = {};
  for (const [id, , , , , base, trend] of ITEMS) {
    if (rand() < 0.08) continue; // 일부 지역은 조사하지 않는 품목
    let p = base * regionBias * (0.95 + rand() * 0.1);
    const arr = dates.map((_, i) => {
      p = p * (1 + trend / 5 + (rand() - 0.5) * 0.02);
      if (i > dates.length - 6 && id === '411') p *= 1.01;
      return rand() < 0.04 ? null : Math.round(p / 10) * 10;
    });
    series[r.code][id] = arr;
  }
}

const output = {
  isMock: true,
  source: '예시 데이터 (실제 가격 아님)',
  updatedAt: end.toISOString(),
  dates,
  items: ITEMS.map(([id, category, name, variety, unit]) => ({ id, category, name, variety, grade: '상품', unit })),
  series,
};

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(output));
console.log(`예시 데이터 저장: ${OUT}`);
