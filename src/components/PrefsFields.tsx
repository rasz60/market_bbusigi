import { useMemo, useState } from 'react';
import { CATEGORIES, REGIONS, SIDO_ORDER, nearbyRegions, regionName, regionsInSido, sidoOf } from '../lib/data';
import { josa } from '../lib/format';
import type { Prefs, ViewMode } from '../lib/types';
import { Icon, type IconName } from './Icon';

/** 1단계 시·도 → 2단계 시·군·구. 검색하면 바로 고를 수 있어요. API가 제공하는 조사 지역만 보여줘요. */
/** noData: 최근 소매 조사 자료가 없는 지역 코드 (데이터를 불러온 뒤에만 알 수 있어요) */
export function RegionPicker({ value, onChange, noData, hide }: {
  value: string;
  onChange: (code: string) => void;
  noData?: Set<string>;
  /** 아예 고를 수 없게 숨길 지역 코드 */
  hide?: Set<string>;
}) {
  const regionsIn = (s: string) => regionsInSido(s).filter((r) => !hide?.has(r.code));
  const [sido, setSido] = useState(() => sidoOf(value) || '');
  const [q, setQ] = useState('');
  const results = useMemo(
    () => (q.trim() ? REGIONS.filter((r) => !hide?.has(r.code) && (r.name.includes(q.trim()) || r.sido.includes(q.trim()))) : []),
    [q, hide],
  );
  const pickSido = (s: string) => {
    setSido(s);
    const list = regionsIn(s);
    // 시·군·구가 하나뿐인 시·도(서울 등)는 바로 선택해요.
    if (list.length === 1) onChange(list[0].code);
  };

  return (
    <div className="region-picker">
      <label className="search-box">
        <Icon name="search" size={18} />
        <input placeholder="지역 검색 (예: 수원, 전남)" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button onClick={() => setQ('')} aria-label="지우기"><Icon name="close" size={16} /></button>}
      </label>

      {q.trim() ? (
        <div className="search-results">
          {results.length === 0 && <p className="hint-text">조사 지역 중에 일치하는 곳이 없어요.</p>}
          {results.map((r) => (
            <button key={r.code} className={`result-row ${value === r.code ? 'on' : ''}`} onClick={() => { onChange(r.code); setSido(r.sido); setQ(''); }}>
              <span>{r.sido === r.name ? r.name : `${r.sido} ${r.name}`}{noData?.has(r.code) && <small className="no-data"> 자료 없음</small>}</span>
              {value === r.code && <Icon name="check" size={18} />}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="field-label">시·도</div>
          <div className="chip-grid">
            {SIDO_ORDER.filter((s) => regionsIn(s).length > 0).map((s) => (
              <button key={s} className={`chip ${sido === s ? 'on' : ''}`} onClick={() => pickSido(s)}>{s}</button>
            ))}
          </div>
          {sido && regionsIn(sido).length > 1 && (
            <>
              <div className="field-label">시·군·구</div>
              <div className="chip-grid">
                {regionsIn(sido).map((r) => (
                  <button key={r.code} className={`chip ${value === r.code ? 'on' : ''} ${noData?.has(r.code) ? 'dim' : ''}`} onClick={() => onChange(r.code)}>{r.name}</button>
                ))}
              </div>
              <p className="hint-text">공공데이터에서 가격을 조사하는 지역만 고를 수 있어요.{noData && noData.size > 0 && ' 흐리게 보이는 지역은 최근 조사 자료가 없어요.'}</p>
            </>
          )}
        </>
      )}

      {value && (
        <div className="selected-line">
          <Icon name="pin" size={16} /> 선택한 지역 <b>{sidoOf(value) === regionName(value) ? regionName(value) : `${sidoOf(value)} ${regionName(value)}`}</b>
        </div>
      )}
      {value && noData?.has(value) && (
        <p className="hint-text warn">최근 이 지역의 소매가격 조사 자료가 없어요. ‘주변 지역까지’나 ‘전국 최저가’ 기준으로 보면 가격을 볼 수 있어요.</p>
      )}
    </div>
  );
}

export function CategoryPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (code: string) =>
    onChange(value.includes(code) ? value.filter((c) => c !== code) : [...value, code]);
  return (
    <>
      <div className="category-picker">
        {CATEGORIES.map((c) => {
          const on = value.includes(c.code);
          return (
            <button key={c.code} className={`cat-tile ${on ? 'on' : ''}`} onClick={() => toggle(c.code)} aria-pressed={on}>
              <span className="emoji">{c.emoji}</span>
              <span className="cat-text"><b>{c.name}</b><small>{c.examples}</small></span>
              <span className="check-dot">{on && <Icon name="check" size={14} stroke={3} />}</span>
            </button>
          );
        })}
      </div>
      <p className="count-line"><Icon name="check" size={14} stroke={3} /> {value.length}개 품목군 선택됨</p>
    </>
  );
}

export function ModePicker({ prefs, onChange }: { prefs: Prefs; onChange: (m: ViewMode) => void }) {
  const near = nearbyRegions(prefs.region).filter((c) => c !== prefs.region).map(regionName);
  const name = regionName(prefs.region);
  const options: { id: ViewMode; icon: IconName; title: string; desc: string; badge?: string }[] = [
    { id: 'region', icon: 'pin', title: '관심 지역 물가만', desc: `${name}에서 조사한 가격만 보여드려요.`, badge: '추천' },
    {
      id: 'nearby',
      icon: 'map',
      title: '주변 지역까지',
      desc: near.length
        ? `${josa(name, '과', '와')} ${near.slice(0, 3).join('·')}${near.length > 3 ? ' 등' : ''}의 평균 가격이에요.`
        : '이 지역은 묶인 주변 조사 지역이 없어 관심 지역 가격만 보여드려요.',
    },
    { id: 'lowest', icon: 'trophy', title: '전국 최저가 기준', desc: '전국 조사 지역 중 가장 낮은 조사 가격과 그 지역을 보여드려요. 실제 매장 최저가는 아니에요.' },
  ];
  return (
    <div className="mode-picker">
      {options.map((o) => (
        <button key={o.id} className={`mode-option ${prefs.mode === o.id ? 'on' : ''}`} onClick={() => onChange(o.id)} aria-pressed={prefs.mode === o.id}>
          <span className="mode-icon"><Icon name={o.icon} size={22} /></span>
          <span className="mode-text">
            <b>{o.title}{o.badge && <em className="badge">{o.badge}</em>}</b>
            <small>{o.desc}</small>
          </span>
        </button>
      ))}
    </div>
  );
}
