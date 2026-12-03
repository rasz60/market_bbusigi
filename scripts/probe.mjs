#!/usr/bin/env node
/**
 * 수집이 실패할 때 원인을 찾는 진단 스크립트. 요청 방식을 바꿔가며 API를 호출하고
 * 응답 앞부분을 출력해요. 인증키는 *** 로 가려서 출력해요.
 *   DATA_GO_KR_KEY=... node scripts/probe.mjs
 */
const KEY = (process.env.DATA_GO_KR_KEY ?? '').trim();
if (!KEY) {
  console.error('DATA_GO_KR_KEY가 없어요.');
  process.exit(1);
}
const BASE = 'https://apis.data.go.kr/B552845/perRegion/price';
const ymd = (d) => d.toISOString().slice(0, 10).replaceAll('-', '');
const now = new Date();
const gte = ymd(new Date(now.getTime() - 14 * 86400000));
const lte = ymd(now);

console.log(`인증키 길이: ${KEY.length}, '%' 포함: ${KEY.includes('%')}, 앞뒤 공백 제거 전후 동일: ${KEY === process.env.DATA_GO_KR_KEY}`);

const keyEncoded = encodeURIComponent(KEY);
const conds = `cond[exmn_ymd::GTE]=${gte}&cond[exmn_ymd::LTE]=${lte}&cond[sgg_cd::EQ]=1101&cond[se_cd::EQ]=01`;
const condsEncoded = conds.replaceAll('[', '%5B').replaceAll(']', '%5D').replaceAll(':', '%3A');

const cases = [
  ['A. 대괄호 그대로 + 키 인코딩', `${BASE}?serviceKey=${keyEncoded}&returnType=JSON&pageNo=1&numOfRows=3&${conds}`],
  ['B. 대괄호 그대로 + 키 원문', `${BASE}?serviceKey=${KEY}&returnType=JSON&pageNo=1&numOfRows=3&${conds}`],
  ['C. 대괄호 인코딩 + 키 인코딩 (기존 방식)', `${BASE}?serviceKey=${keyEncoded}&returnType=JSON&pageNo=1&numOfRows=3&${condsEncoded}`],
  ['D. 조건 없이 + 키 인코딩', `${BASE}?serviceKey=${keyEncoded}&returnType=JSON&pageNo=1&numOfRows=3`],
  ['E. 조건 없이 + 키 원문', `${BASE}?serviceKey=${KEY}&returnType=JSON&pageNo=1&numOfRows=3`],
  ['F. XML 응답 + 대괄호 그대로', `${BASE}?serviceKey=${keyEncoded}&returnType=XML&pageNo=1&numOfRows=3&${conds}`],
];

for (const [name, url] of cases) {
  try {
    const res = await fetch(url);
    const text = await res.text();
    console.log(`\n### ${name} → HTTP ${res.status}`);
    console.log(text.slice(0, 600).replaceAll(KEY, '***').replaceAll(keyEncoded, '***'));
  } catch (e) {
    console.log(`\n### ${name} → 요청 실패: ${e.message}`);
  }
}
