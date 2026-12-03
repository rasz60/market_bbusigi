#!/usr/bin/env node
/**
 * 가격 수집이 실패했을 때 실행해요.
 * - 지금 배포된 데이터가 실제 데이터면 그대로 유지하고, 수집 실패 시각(collectFailedAt)을 표시해요.
 * - 실제 데이터가 없으면(처음이거나 예시 데이터뿐이면) unavailable 데이터를 만들어
 *   앱에서 "조회가 어렵다"는 안내가 나오게 해요. 예시 가격은 절대 배포하지 않아요.
 *
 *   node scripts/fallback.mjs <배포된 prices.json 주소>
 */
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public/data/prices.json');
const url = process.argv[2];
const now = new Date().toISOString();

let prev = null;
if (url) {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (res.ok) prev = await res.json();
  } catch (e) {
    console.log(`기존 데이터를 받지 못했어요: ${e.message}`);
  }
}

const usable = prev && !prev.isMock && !prev.unavailable && prev.items?.length && prev.dates?.length;
const output = usable
  ? { ...prev, collectFailedAt: now }
  : {
      isMock: false,
      unavailable: true,
      source: '한국농수산식품유통공사 지역별 품목별 도·소매 가격정보 (공공데이터포털)',
      updatedAt: now,
      collectFailedAt: now,
      dates: [],
      items: [],
      series: {},
    };

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(output));
console.log(usable ? `기존 실제 데이터를 유지해요 (마지막 조사일 ${prev.dates.at(-1)}).` : '유지할 실제 데이터가 없어 "조회 불가" 상태로 배포해요.');
