#!/usr/bin/env node
/**
 * 수집 결과가 0건일 때 원인을 찾기 위한 진단 스크립트.
 * 조건을 바꿔가며 API를 호출하고 응답 앞부분과 건수를 출력해요. 인증키는 출력하지 않아요.
 *   DATA_GO_KR_KEY=... node scripts/probe.mjs
 */
const KEY = process.env.DATA_GO_KR_KEY;
if (!KEY) {
  console.error('DATA_GO_KR_KEY가 없어요.');
  process.exit(1);
}
const ENDPOINT = 'https://apis.data.go.kr/B552845/perRegion/price';
const ymd = (d) => d.toISOString().slice(0, 10).replaceAll('-', '');
const now = new Date();
const daysAgo = (n) => ymd(new Date(now.getTime() - n * 86400000));

const cases = [
  { name: '기본(소매, 서울, 최근 35일)', cond: { 'cond[exmn_ymd::GTE]': daysAgo(34), 'cond[exmn_ymd::LTE]': daysAgo(0), 'cond[se_cd::EQ]': '01', 'cond[sgg_cd::EQ]': '1101' } },
  { name: '구분코드 없이', cond: { 'cond[exmn_ymd::GTE]': daysAgo(34), 'cond[exmn_ymd::LTE]': daysAgo(0), 'cond[sgg_cd::EQ]': '1101' } },
  { name: '최근 1년', cond: { 'cond[exmn_ymd::GTE]': daysAgo(365), 'cond[exmn_ymd::LTE]': daysAgo(0), 'cond[sgg_cd::EQ]': '1101' } },
  { name: '2024년 1월', cond: { 'cond[exmn_ymd::GTE]': '20240101', 'cond[exmn_ymd::LTE]': '20240131', 'cond[sgg_cd::EQ]': '1101' } },
  { name: '조건 최소(지역만)', cond: { 'cond[sgg_cd::EQ]': '1101' } },
];

for (const c of cases) {
  for (const returnType of ['JSON', 'json']) {
    const params = new URLSearchParams({ serviceKey: KEY, returnType, pageNo: '1', numOfRows: '3', ...c.cond });
    try {
      const res = await fetch(`${ENDPOINT}?${params}`);
      const text = await res.text();
      console.log(`\n### ${c.name} / returnType=${returnType} → HTTP ${res.status}`);
      console.log(text.slice(0, 700).replaceAll(KEY, '***'));
    } catch (e) {
      console.log(`\n### ${c.name} / returnType=${returnType} → 요청 실패: ${e.message}`);
    }
  }
}
