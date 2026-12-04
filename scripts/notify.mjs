/**
 * 희망가 토스 알림 발송 (가격 수집 직후 GitHub Actions에서 실행)
 *
 * 1. Supabase에서 희망가 목록을 읽어요 (service_role 키).
 * 2. 방금 수집한 prices.json의 지역별 최근 가격과 비교해요.
 * 3. 새로 도달한 사용자에게 토스 기능성 메시지를 보내고 alerted=true로 표시해요.
 *    희망가 위로 다시 올라간 목표는 alerted=false로 되돌려요 (다시 내려오면 또 알려요).
 *
 * 필요한 값 (GitHub 시크릿)
 *   SUPABASE_SERVICE_ROLE_KEY  필수. 없으면 아무것도 하지 않아요.
 *   TOSS_MTLS_CERT, TOSS_MTLS_KEY  앱인토스 콘솔에서 받은 mTLS 인증서/키 (PEM 내용)
 *   TOSS_TEMPLATE_CODE  기능성 메시지 템플릿 코드 (없으면 src/config/push.json의 templateCode)
 * 인증서나 템플릿 코드가 없으면 발송 대상만 계산해서 로그로 보여줘요 (표시는 바꾸지 않아요).
 *
 * 요청 형식: 헤더 x-anon-key, 본문 { templateSetCode, context } (템플릿 코드 = 콘솔 기능성 캠페인의 '발송 코드').
 * context 키(itemName, unit, regionName, price, targetPrice, otherCount)는 콘솔 템플릿 변수 이름과 같아야 해요.
 */
import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(fs.readFileSync(path.resolve(root, p), 'utf8'));
const pushConfig = readJson('src/config/push.json');
const { regions } = readJson('src/config/regions.json');

const SUPABASE_URL = process.env.SUPABASE_URL || pushConfig.supabaseUrl;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const CERT = process.env.TOSS_MTLS_CERT;
const KEY = process.env.TOSS_MTLS_KEY;
const TEMPLATE = process.env.TOSS_TEMPLATE_CODE || pushConfig.templateCode;
// TOSS_SEND_URL은 로컬 테스트용이에요.
const SEND_URL = process.env.TOSS_SEND_URL || 'https://apps-in-toss-api.toss.im/api-partner/v1/apps-in-toss/messenger/send-message';
const DATA = process.argv[2] || 'public/data/prices.json';

const mask = (k) => `${k.slice(0, 4)}…${k.slice(-4)}`;
const regionName = (c) => regions.find((r) => r.code === c)?.name ?? c;

if (!SERVICE_KEY) {
  console.log('SUPABASE_SERVICE_ROLE_KEY가 없어서 희망가 알림을 건너뛰어요.');
  process.exit(0);
}

const data = readJson(DATA);
if (data.isMock || data.unavailable || data.collectFailedAt) {
  console.log('예시 데이터이거나 이번 수집이 실패해서, 오래된 가격으로 알림을 보내지 않도록 건너뛰어요.');
  process.exit(0);
}
const itemName = (id) => data.items.find((i) => i.id === id)?.name ?? id;
const itemUnit = (id) => data.items.find((i) => i.id === id)?.unit ?? '';
const latest = (region, item) => {
  const arr = data.series[region]?.[item] ?? [];
  for (let i = arr.length - 1; i >= 0; i--) if (arr[i] !== null) return arr[i];
  return null;
};

async function supabase(pathAndQuery, init = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${pathAndQuery}`, {
    ...init,
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', ...init.headers },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.status === 204 ? null : res.json();
}

async function loadTargets() {
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const page = await supabase(`price_targets?select=anon_key,item_id,region,price,alerted&order=anon_key,item_id&limit=1000&offset=${offset}`);
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

const setAlerted = (t, alerted) =>
  supabase(`price_targets?anon_key=eq.${encodeURIComponent(t.anon_key)}&item_id=eq.${t.item_id}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify(alerted ? { alerted: true, notified_at: new Date().toISOString() } : { alerted: false }),
  });

function sendMessage(anonKey, context) {
  const body = JSON.stringify({ templateSetCode: TEMPLATE, context });
  return new Promise((resolve) => {
    const req = https.request(
      SEND_URL,
      { method: 'POST', cert: CERT, key: KEY, headers: { 'Content-Type': 'application/json', 'x-anon-key': anonKey, 'Content-Length': Buffer.byteLength(body) } },
      (res) => {
        let text = '';
        res.on('data', (c) => (text += c));
        res.on('end', () => {
          let json = null;
          try { json = JSON.parse(text); } catch { /* 본문이 JSON이 아닐 수 있어요 */ }
          // HTTP 200이어도 실제로는 못 보낸 경우가 있어요(예: 알림 미동의 TERMS_DISAGREED_MEMBER → msgCount 0).
          const result = json?.success ?? json ?? {};
          const msgCount = typeof result.msgCount === 'number' ? result.msgCount : null;
          const ok = res.statusCode >= 200 && res.statusCode < 300 && json?.resultType !== 'FAIL' && msgCount !== 0;
          resolve({ ok, status: res.statusCode, detail: ok ? '' : text.slice(0, 300) });
        });
      },
    );
    req.on('error', (e) => resolve({ ok: false, status: 0, detail: e.message }));
    req.setTimeout(15000, () => req.destroy(new Error('timeout')));
    req.end(body);
  });
}

const targets = await loadTargets();
const reached = new Map(); // anon_key -> [{ target, price }]
const risen = [];
for (const t of targets) {
  const price = latest(t.region, t.item_id);
  if (price === null) continue;
  if (price <= t.price && !t.alerted) {
    if (!reached.has(t.anon_key)) reached.set(t.anon_key, []);
    reached.get(t.anon_key).push({ t, price });
  } else if (price > t.price && t.alerted) {
    risen.push(t);
  }
}

for (const t of risen) await setAlerted(t, false);
console.log(`희망가 ${targets.length}개 · 새로 도달 ${[...reached.values()].flat().length}개(사용자 ${reached.size}명) · 다시 오른 ${risen.length}개`);

const canSend = !!(CERT && KEY && TEMPLATE);
if (!canSend) {
  console.log('mTLS 인증서나 템플릿 코드가 없어서 발송하지 않고 대상만 확인했어요.');
  process.exit(0);
}

let sent = 0;
let failed = 0;
for (const [anonKey, hits] of reached) {
  // 한 사람에게는 한 번만 보내요: 가장 많이 내려간 품목을 대표로, 나머지는 개수로 알려요.
  hits.sort((a, b) => a.price / a.t.price - b.price / b.t.price);
  const { t, price } = hits[0];
  const context = {
    itemName: itemName(t.item_id),
    unit: itemUnit(t.item_id),
    regionName: regionName(t.region),
    price: price.toLocaleString('ko-KR'),
    targetPrice: t.price.toLocaleString('ko-KR'),
    otherCount: String(hits.length - 1),
  };
  const res = await sendMessage(anonKey, context);
  if (res.ok) {
    for (const h of hits) await setAlerted(h.t, true);
    sent++;
  } else {
    failed++;
    console.log(`발송 실패 ${mask(anonKey)}: HTTP ${res.status} ${res.detail}`);
  }
}
console.log(`발송 완료 ${sent}명 · 실패 ${failed}명`);
