import { useEffect, useState, type ReactNode } from 'react';
import type { ItemStat } from '../lib/compute';
import { REGIONS, categoryOf, latestPrice, regionFullName, regionName } from '../lib/data';
import { won } from '../lib/format';
import type { PriceTarget } from '../lib/targets';
import type { PriceData } from '../lib/types';
import { MAX_FAVORITES } from '../lib/useUserItems';
import { Icon } from './Icon';
import { TARGET_PROMO } from './Tutorial';

const roundPrice = (n: number) => Math.max(10, Math.round(n / 10) * 10);

/* ---------------- 토스트 ---------------- */
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2200);
    return () => clearTimeout(t);
  }, [msg]);
  return { toast: msg && <div className="toast" role="status">{msg}</div>, show: setMsg };
}

export const FAVORITE_LIMIT_MSG = `관심 상품은 ${MAX_FAVORITES}개까지 등록할 수 있어요`;

/* ---------------- 관심 상품 별 버튼 ---------------- */
export function FavoriteButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button className={`fav-btn ${on ? 'on' : ''}`} onClick={onToggle} aria-pressed={on} aria-label={on ? '관심 상품 해제' : '관심 상품 등록'}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
        <path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z"
          fill={on ? '#ffc342' : 'none'} stroke={on ? '#ffc342' : '#b0b8c1'} strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/* ---------------- 홈: 희망가 도달 알림 ---------------- */
export function TargetAlertCard({ hits, onOpen, onAck }: {
  hits: { stat: ItemStat; target: PriceTarget; price: number | null }[];
  onOpen: (s: ItemStat) => void;
  onAck: () => void;
}) {
  if (hits.length === 0) return null;
  return (
    <section className="alert-card" role="alert">
      <div className="alert-head">
        <b>🎯 희망가에 도달했어요</b>
        <button className="alert-ack" onClick={onAck}>확인</button>
      </div>
      {hits.map(({ stat, target, price }) => (
        <button key={stat.item.id} className="alert-row" onClick={() => onOpen(stat)}>
          <span className="row-emoji">{categoryOf(stat.item.category)?.emoji}</span>
          <span className="alert-text">
            <b>{stat.item.name} <small>{stat.item.unit}</small></b>
            <small>{regionName(target.region)} · 희망가 {won(target.price)} → 지금 <em>{won(price)}</em></small>
          </span>
          <Icon name="right" size={16} />
        </button>
      ))}
      <p className="alert-note">조사 가격 기준이에요. 실제 매장 가격은 다를 수 있어요.</p>
    </section>
  );
}

/* ---------------- 품목 상세: 희망가 설정 ---------------- */
export function TargetEditor({ data, stat, target, defaultRegion, onSave, onRemove }: {
  data: PriceData;
  stat: ItemStat;
  target: PriceTarget | undefined;
  /** 새로 설정할 때 처음 고를 지역 (관심 지역) */
  defaultRegion: string;
  onSave: (price: number, region: string) => boolean;
  onRemove: () => void;
}) {
  // 이 품목의 조사 가격이 있는 지역만 고를 수 있어요.
  const options = REGIONS.map((r) => ({ code: r.code, price: latestPrice(data, r.code, stat.item.id) })).filter(
    (o): o is { code: string; price: number } => o.price !== null,
  );
  const pickDefault = () =>
    target?.region && options.some((o) => o.code === target.region)
      ? target.region
      : options.some((o) => o.code === defaultRegion)
        ? defaultRegion
        : (options[0]?.code ?? '');
  const [region, setRegion] = useState(pickDefault);
  const [value, setValue] = useState(target ? String(target.price) : '');
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    setValue(target ? String(target.price) : '');
    setRegion(pickDefault());
  }, [target?.price, target?.region]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = options.find((o) => o.code === region)?.price ?? null;
  const num = Number(value.replaceAll(',', ''));
  const valid = Number.isFinite(num) && num > 0;
  const presets = current ? [5, 10, 20].map((p) => ({ label: `-${p}%`, price: roundPrice(current * (1 - p / 100)) })) : [];
  const reachedNow = valid && current !== null && current <= num;

  const save = () => {
    if (!valid || !region) return;
    setMsg(onSave(num, region) ? '희망가를 저장했어요. 도달하면 홈에서 알려드릴게요.' : '희망가는 10개 품목까지 설정할 수 있어요.');
  };

  return (
    <section className="card target-card">
      <h2 className="card-title">희망가 알림</h2>
      {!target && <p className="promo-line"><Icon name="bell" size={15} /> {TARGET_PROMO}</p>}
      <p className="section-sub">고른 지역의 {stat.item.unit} 기준 조사 가격이 희망가 이하가 되면 앱에서 알려드려요.</p>
      {options.length === 0 ? (
        <p className="hint-text">이 품목은 최근 조사 가격이 있는 지역이 없어서 희망가를 설정할 수 없어요.</p>
      ) : (
        <label className="target-region">
          <span>비교 지역</span>
          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            {options.map((o) => (
              <option key={o.code} value={o.code}>
                {regionFullName(o.code)} · 지금 {won(o.price)}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="target-input">
        <input
          inputMode="numeric"
          placeholder={current ? `예: ${roundPrice(current * 0.9).toLocaleString()}` : '희망 가격'}
          value={value ? Number(value.replaceAll(',', '')).toLocaleString('ko-KR') : ''}
          onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, ''))}
        />
        <span>원 / {stat.item.unit}</span>
      </div>
      {presets.length > 0 && (
        <div className="preset-row">
          {presets.map((p) => (
            <button key={p.label} className="chip" onClick={() => setValue(String(p.price))}>
              현재가 {p.label}
            </button>
          ))}
        </div>
      )}
      {reachedNow && <p className="hint-text warn">현재 가격이 이미 희망가 이하예요. 저장하면 바로 알림이 떠요.</p>}
      <div className="target-actions">
        {target && <button className="btn-line" onClick={() => { onRemove(); setMsg('희망가를 삭제했어요.'); }}>삭제</button>}
        <button className="btn-primary" disabled={!valid || !region} onClick={save}>{target ? '희망가 변경' : '희망가 저장'}</button>
      </div>
      {msg && <p className="hint-text">{msg}</p>}
    </section>
  );
}

/* ---------------- 설정: 내 관심 상품 · 희망가 목록 ---------------- */
export function MyItemsCard({ favoriteStats, targetRows, onOpen, onRemoveFavorite, onRemoveTarget, pushRow }: {
  favoriteStats: ItemStat[];
  targetRows: { stat: ItemStat; target: PriceTarget; price: number | null; reached: boolean }[];
  onOpen: (s: ItemStat) => void;
  onRemoveFavorite: (id: string) => void;
  onRemoveTarget: (id: string) => void;
  pushRow?: ReactNode;
}) {
  return (
    <>
      <section className="card">
        <h2 className="card-title">관심 상품 <small className="count">{favoriteStats.length}/{MAX_FAVORITES}</small></h2>
        {favoriteStats.length === 0 && <p className="hint-text">품목 화면에서 ☆를 눌러 관심 상품을 추가해 보세요.</p>}
        {favoriteStats.map((s) => (
          <div key={s.item.id} className="my-row">
            <button className="my-main" onClick={() => onOpen(s)}>
              <span className="row-emoji">{categoryOf(s.item.category)?.emoji}</span>
              <span><b>{s.item.name}</b><small>{s.item.unit} · {s.latest === null ? '최근 가격 정보 없음' : won(s.latest)}</small></span>
            </button>
            <button className="icon-btn" onClick={() => onRemoveFavorite(s.item.id)} aria-label="관심 상품 해제"><Icon name="close" size={16} /></button>
          </div>
        ))}
      </section>
      <section className="card">
        <h2 className="card-title">희망가 알림 <small className="count">{targetRows.length}/10</small></h2>
        {targetRows.length === 0 && <p className="hint-text">{TARGET_PROMO} 품목 화면에서 설정할 수 있어요.</p>}
        {targetRows.map(({ stat, target, price, reached }) => (
          <div key={stat.item.id} className="my-row">
            <button className="my-main" onClick={() => onOpen(stat)}>
              <span className="row-emoji">{categoryOf(stat.item.category)?.emoji}</span>
              <span>
                <b>{stat.item.name} {reached && <em className="badge">도달</em>}</b>
                <small>{regionName(target.region)} · 희망가 {won(target.price)} · 지금 {price === null ? '가격 정보 없음' : won(price)} ({stat.item.unit})</small>
              </span>
            </button>
            <button className="icon-btn" onClick={() => onRemoveTarget(stat.item.id)} aria-label="희망가 삭제"><Icon name="close" size={16} /></button>
          </div>
        ))}
        {pushRow}
      </section>
    </>
  );
}
