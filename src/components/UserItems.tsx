import { useEffect, useState } from 'react';
import type { ItemStat } from '../lib/compute';
import { categoryOf } from '../lib/data';
import { won } from '../lib/format';
import type { PriceTarget } from '../lib/targets';
import { MAX_FAVORITES } from '../lib/useUserItems';
import { Icon } from './Icon';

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
  hits: { stat: ItemStat; target: PriceTarget }[];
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
      {hits.map(({ stat, target }) => (
        <button key={stat.item.id} className="alert-row" onClick={() => onOpen(stat)}>
          <span className="row-emoji">{categoryOf(stat.item.category)?.emoji}</span>
          <span className="alert-text">
            <b>{stat.item.name} <small>{stat.item.unit}</small></b>
            <small>희망가 {won(target.price)} → 지금 <em>{won(stat.latest)}</em></small>
          </span>
          <Icon name="right" size={16} />
        </button>
      ))}
      <p className="alert-note">조사 가격 기준이에요. 실제 매장 가격은 다를 수 있어요.</p>
    </section>
  );
}

/* ---------------- 품목 상세: 희망가 설정 ---------------- */
export function TargetEditor({ stat, target, onSave, onRemove }: {
  stat: ItemStat;
  target: PriceTarget | undefined;
  onSave: (price: number) => boolean;
  onRemove: () => void;
}) {
  const [value, setValue] = useState(target ? String(target.price) : '');
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => setValue(target ? String(target.price) : ''), [target?.price]);

  const current = stat.latest;
  const num = Number(value.replaceAll(',', ''));
  const valid = Number.isFinite(num) && num > 0;
  const presets = current ? [5, 10, 20].map((p) => ({ label: `-${p}%`, price: roundPrice(current * (1 - p / 100)) })) : [];
  const reachedNow = valid && current !== null && current <= num;

  const save = () => {
    if (!valid) return;
    setMsg(onSave(num) ? '희망가를 저장했어요. 도달하면 홈에서 알려드릴게요.' : '희망가는 10개 품목까지 설정할 수 있어요.');
  };

  return (
    <section className="card target-card">
      <h2 className="card-title">희망가 알림</h2>
      <p className="section-sub">{stat.item.unit} 기준 가격으로 입력해 주세요. 조사 가격이 희망가 이하가 되면 앱에서 알려드려요.</p>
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
        <button className="btn-primary" disabled={!valid} onClick={save}>{target ? '희망가 변경' : '희망가 저장'}</button>
      </div>
      {msg && <p className="hint-text">{msg}</p>}
    </section>
  );
}

/* ---------------- 설정: 내 관심 상품 · 희망가 목록 ---------------- */
export function MyItemsCard({ favoriteStats, targetRows, onOpen, onRemoveFavorite, onRemoveTarget }: {
  favoriteStats: ItemStat[];
  targetRows: { stat: ItemStat; target: PriceTarget; reached: boolean }[];
  onOpen: (s: ItemStat) => void;
  onRemoveFavorite: (id: string) => void;
  onRemoveTarget: (id: string) => void;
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
        {targetRows.length === 0 && <p className="hint-text">품목 화면에서 희망가를 설정하면 도달했을 때 홈에서 알려드려요.</p>}
        {targetRows.map(({ stat, target, reached }) => (
          <div key={stat.item.id} className="my-row">
            <button className="my-main" onClick={() => onOpen(stat)}>
              <span className="row-emoji">{categoryOf(stat.item.category)?.emoji}</span>
              <span>
                <b>{stat.item.name} {reached && <em className="badge">도달</em>}</b>
                <small>희망가 {won(target.price)} · 지금 {stat.latest === null ? '가격 정보 없음' : won(stat.latest)} ({stat.item.unit})</small>
              </span>
            </button>
            <button className="icon-btn" onClick={() => onRemoveTarget(stat.item.id)} aria-label="희망가 삭제"><Icon name="close" size={16} /></button>
          </div>
        ))}
      </section>
    </>
  );
}
