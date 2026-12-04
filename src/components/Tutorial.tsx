import { useEffect, useMemo, useState } from 'react';
import { allStats, categoryChange, type ItemStat } from '../lib/compute';
import { REGIONS, categoryOf, latestPrice, regionName } from '../lib/data';
import { arrow, pct, trendClass, won } from '../lib/format';
import { useBack } from '../lib/back';
import type { PriceData, Prefs } from '../lib/types';
import { Icon } from './Icon';

/** 처음 접속한 사람에게 한 번 보여주는 사용 방법. 설정에서 다시 볼 수 있어요. */
export const TUTORIAL_KEY = 'tutorial.v1';

export const TARGET_PROMO = '희망가를 입력해서 알림을 받아보세요.';

const roundPrice = (n: number) => Math.max(10, Math.round(n / 10) * 10);

const STEPS = [
  { title: '이번 주 장바구니 물가를\n한눈에 볼 수 있어요', sub: '관심 지역의 가격이 지난주보다 얼마나 올랐는지, 내렸는지 알려드려요.' },
  { title: '품목을 누르면\n지역별 가격을 비교해요', sub: '어느 지역이 더 싼지, 우리 동네와 얼마나 차이 나는지 볼 수 있어요.' },
  { title: '희망가를 정해 두면\n그 가격에 알려드려요', sub: `${TARGET_PROMO} 조사 가격이 희망가 이하로 내려오면 알려드려요.` },
];
export const TARGET_STEP = STEPS.length - 1;

/** 희망가를 걸어볼 만한 품목: 관심 지역(없으면 가격이 있는 지역)의 최근 가격이 있는 품목 */
function useCandidates(data: PriceData, prefs: Prefs) {
  return useMemo(() => {
    const stats = allStats(data, prefs);
    const regionFor = (id: string) =>
      latestPrice(data, prefs.region, id) !== null ? prefs.region : REGIONS.find((r) => latestPrice(data, r.code, id) !== null)?.code;
    return [...stats]
      .sort((a, b) => Math.abs(b.change ?? 0) - Math.abs(a.change ?? 0))
      .map((s) => ({ stat: s, region: regionFor(s.item.id) }))
      .filter((c): c is { stat: ItemStat; region: string } => !!c.region)
      .slice(0, 4);
  }, [data, prefs]);
}

export function Tutorial({ data, prefs, startStep = 0, onlyTarget = false, onSaveTarget, onClose }: {
  data: PriceData;
  prefs: Prefs;
  startStep?: number;
  /** 홈의 유도 문구에서 열면 희망가 단계만 보여줘요. */
  onlyTarget?: boolean;
  onSaveTarget: (itemId: string, price: number, region: string) => boolean;
  /** saved: 희망가를 저장하고 닫았는지 */
  onClose: (saved: boolean) => void;
}) {
  const [step, setStep] = useState(onlyTarget ? TARGET_STEP : startStep);
  const first = onlyTarget ? TARGET_STEP : startStep;
  useBack(true, () => (step > first ? setStep(step - 1) : onClose(false)));

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  const last = step === TARGET_STEP;
  return (
    <div className="tutorial" role="dialog" aria-modal="true" aria-label="사용 방법">
      <div className="tutorial-top">
        {onlyTarget ? <span /> : (
          <div className="tutorial-dots" aria-label={`${step + 1} / ${STEPS.length}`}>
            {STEPS.map((_, i) => <i key={i} className={i === step ? 'on' : ''} />)}
          </div>
        )}
        <button className="tutorial-skip" onClick={() => onClose(false)}>{onlyTarget ? '닫기' : last ? '나중에 할게요' : '건너뛰기'}</button>
      </div>
      <h1 className="tutorial-title">{STEPS[step].title}</h1>
      <p className="tutorial-sub">{STEPS[step].sub}</p>
      <div className="tutorial-body" key={step}>
        {step === 0 && <PreviewSummary data={data} prefs={prefs} />}
        {step === 1 && <PreviewRegions data={data} prefs={prefs} />}
        {step === 2 && <TargetTry data={data} prefs={prefs} onSave={onSaveTarget} onDone={() => onClose(true)} />}
      </div>
      {!last && (
        <div className="cta-bar">
          <button className="cta" onClick={() => setStep(step + 1)}>다음 <Icon name="right" size={18} /></button>
        </div>
      )}
    </div>
  );
}

/* 1단계: 홈 요약 미리보기 (실제 데이터) */
function PreviewSummary({ data, prefs }: { data: PriceData; prefs: Prefs }) {
  const stats = useMemo(() => allStats(data, prefs), [data, prefs]);
  const overall = categoryChange(stats);
  const cats = prefs.categories.slice(0, 3).map((c) => ({ c, info: categoryOf(c), ch: categoryChange(stats, c) }));
  return (
    <div className="tut-card">
      <small className="tut-label">{regionName(prefs.region)} · 이번 주 장보기 물가</small>
      <p className={`tut-big ${trendClass(overall)}`}>{overall === null ? '—' : <>{pct(overall)} {arrow(overall)}</>}</p>
      <div className="tut-cats">
        {cats.map(({ c, info, ch }) => (
          <span key={c}>{info?.emoji} {info?.name} <b className={trendClass(ch)}>{pct(ch)}</b></span>
        ))}
      </div>
    </div>
  );
}

/* 2단계: 지역별 가격 미리보기 (실제 데이터, 변동 큰 품목 하나) */
function PreviewRegions({ data, prefs }: { data: PriceData; prefs: Prefs }) {
  const cands = useCandidates(data, prefs);
  const pick = cands[0]?.stat;
  if (!pick) return null;
  const rows = REGIONS.map((r) => ({ r, p: latestPrice(data, r.code, pick.item.id) }))
    .filter((x): x is { r: (typeof REGIONS)[number]; p: number } => x.p !== null)
    .sort((a, b) => a.p - b.p);
  const mine = rows.findIndex((x) => x.r.code === prefs.region);
  const shown = [...new Set([0, 1, 2, mine].filter((i) => i >= 0 && i < rows.length))].sort((a, b) => a - b);
  return (
    <div className="tut-card">
      <small className="tut-label">{categoryOf(pick.item.category)?.emoji} {pick.item.name} {pick.item.unit} · 지역별 최근 가격</small>
      <ol className="tut-rank">
        {shown.map((i) => (
          <li key={rows[i].r.code} className={i === mine ? 'mine' : ''}>
            <span>{i + 1}</span><b>{regionName(rows[i].r.code)}</b><em>{won(rows[i].p)}</em>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* 3단계: 희망가 직접 입력 (실제로 저장돼요) */
function TargetTry({ data, prefs, onSave, onDone }: {
  data: PriceData;
  prefs: Prefs;
  onSave: (itemId: string, price: number, region: string) => boolean;
  onDone: () => void;
}) {
  const cands = useCandidates(data, prefs);
  const [idx, setIdx] = useState(0);
  const cur = cands[idx];
  const now = cur ? latestPrice(data, cur.region, cur.stat.item.id) : null;
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  // 품목을 바꾸면 지금 가격의 10% 아래를 먼저 채워 둬요.
  useEffect(() => {
    setValue(now ? String(roundPrice(now * 0.9)) : '');
    setError(null);
  }, [idx, now]);

  if (!cur || now === null) return <p className="hint-text">희망가를 설정할 수 있는 품목이 아직 없어요. 품목 화면에서 언제든 설정할 수 있어요.</p>;
  const num = Number(value.replaceAll(',', ''));
  const valid = Number.isFinite(num) && num > 0;
  const save = () => {
    if (!valid) return;
    if (onSave(cur.stat.item.id, num, cur.region)) onDone();
    else setError('희망가는 10개 품목까지 설정할 수 있어요.');
  };

  return (
    <>
      <div className="tut-items" role="radiogroup" aria-label="품목 고르기">
        {cands.map((c, i) => (
          <button key={c.stat.item.id} role="radio" aria-checked={i === idx} className={`chip ${i === idx ? 'on' : ''}`} onClick={() => setIdx(i)}>
            {categoryOf(c.stat.item.category)?.emoji} {c.stat.item.name}
          </button>
        ))}
      </div>
      <div className="tut-card">
        <small className="tut-label">{regionName(cur.region)} · {cur.stat.item.unit} 지금 가격</small>
        <p className="tut-now">{won(now)}</p>
        <div className="target-input">
          <input
            inputMode="numeric"
            aria-label="희망 가격"
            value={value ? Number(value.replaceAll(',', '')).toLocaleString('ko-KR') : ''}
            onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, ''))}
          />
          <span>원 이하</span>
        </div>
        <div className="preset-row">
          {[5, 10, 20].map((p) => {
            const price = roundPrice(now * (1 - p / 100));
            return (
              <button key={p} className={`chip ${num === price ? 'on' : ''}`} onClick={() => setValue(String(price))}>-{p}%</button>
            );
          })}
        </div>
        {error && <p className="hint-text warn">{error}</p>}
      </div>
      <div className="cta-bar">
        <button className="cta" disabled={!valid} onClick={save}>희망가 저장하고 시작하기</button>
      </div>
    </>
  );
}
