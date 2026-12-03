export const won = (n: number | null | undefined) =>
  n === null || n === undefined ? '-' : `${Math.round(n).toLocaleString('ko-KR')}원`;

export const pct = (n: number | null | undefined, digits = 1) =>
  n === null || n === undefined ? '-' : Math.abs(n) < 0.05 ? '0.0%' : `${n > 0 ? '+' : ''}${n.toFixed(digits)}%`;

/** ±0.05% 미만은 '변동 없음'으로 봐요 */
const isFlat = (n: number | null | undefined) => n === null || n === undefined || Math.abs(n) < 0.05;
export const arrow = (n: number | null | undefined) => (isFlat(n) ? '' : n! > 0 ? '▲' : '▼');
export const trendClass = (n: number | null | undefined) => (isFlat(n) ? 'flat' : n! > 0 ? 'up' : 'down');

export function shortDate(iso: string) {
  const [, m, d] = iso.split('-');
  return `${Number(m)}.${Number(d)}`;
}

export function koreanDate(iso: string) {
  const [, m, d] = iso.split('-');
  return `${Number(m)}월 ${Number(d)}일`;
}

/** 받침 여부에 따라 조사를 붙여요. 예: josa('서울', '과', '와') → '서울과' */
export function josa(word: string, withBatchim: string, withoutBatchim: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const has = code >= 0 && code <= 11171 && code % 28 !== 0;
  return word + (has ? withBatchim : withoutBatchim);
}
