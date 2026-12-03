import { CATEGORIES, REGIONS, REGION_GROUPS, nearbyRegions, regionName } from '../lib/data';
import type { Prefs, ViewMode } from '../lib/types';
import { josa } from '../lib/format';

export function RegionPicker({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const groups = Object.keys(REGION_GROUPS);
  return (
    <div className="region-picker">
      {groups.map((g) => (
        <div key={g} className="region-group">
          <div className="group-title">{REGION_GROUPS[g]}</div>
          <div className="chips">
            {REGIONS.filter((r) => r.group === g).map((r) => (
              <button key={r.code} className={`chip ${value === r.code ? 'on' : ''}`} onClick={() => onChange(r.code)}>
                {r.name}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function CategoryPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (code: string) =>
    onChange(value.includes(code) ? value.filter((c) => c !== code) : [...value, code]);
  return (
    <div className="category-picker">
      {CATEGORIES.map((c) => (
        <button key={c.code} className={`cat-tile ${value.includes(c.code) ? 'on' : ''}`} onClick={() => toggle(c.code)}>
          <span className="emoji">{c.emoji}</span>
          <span>{c.name}</span>
          {value.includes(c.code) && <span className="check">✓</span>}
        </button>
      ))}
    </div>
  );
}

export function ModePicker({ prefs, onChange }: { prefs: Prefs; onChange: (m: ViewMode) => void }) {
  const near = nearbyRegions(prefs.region).filter((c) => c !== prefs.region).map(regionName);
  const options: { id: ViewMode; title: string; desc: string }[] = [
    { id: 'region', title: '관심 지역 물가만 보고 싶어요', desc: `${regionName(prefs.region)}에서 조사한 가격만 보여드려요.` },
    {
      id: 'nearby',
      title: '관심 지역 주변 물가까지 보고 싶어요',
      desc: near.length ? `${josa(regionName(prefs.region), '과', '와')} ${near.slice(0, 3).join('·')}${near.length > 3 ? ' 등' : ''}의 평균 가격이에요.` : '주변 지역이 없어서 관심 지역 가격만 보여드려요.',
    },
    { id: 'lowest', title: '전국 최저가 기준 물가를 보고 싶어요', desc: '전국 조사 지역 중 가장 싼 가격과 그 지역을 보여드려요.' },
  ];
  return (
    <div className="mode-picker">
      {options.map((o) => (
        <button key={o.id} className={`mode-option ${prefs.mode === o.id ? 'on' : ''}`} onClick={() => onChange(o.id)}>
          <span className="radio" />
          <span>
            <b>{o.title}</b>
            <small>{o.desc}</small>
          </span>
        </button>
      ))}
    </div>
  );
}
