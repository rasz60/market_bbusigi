import { createContext, useContext, useState } from 'react';
import type { ItemStat } from '../lib/compute';
import { REGIONS, regionFullName } from '../lib/data';
import { won } from '../lib/format';
import { HOME_LOCATION_NOTICE, LOCATE_ERROR_MSG, LocateFailure, locateHome } from '../lib/location';
import { Icon } from './Icon';
import { RegionPicker } from './PrefsFields';

/** 우리 동네로 고를 수 없는 지역: 한 지점이 아닌 ‘온라인’ */
const NOT_A_PLACE = new Set(REGIONS.filter((r) => r.group === 'online').map((r) => r.code));

/* ---------------- 우리 동네 설정 (위치 → 직접 선택) ---------------- */
export function HomeLocator({ value, onChange, noData }: {
  value: string | undefined;
  onChange: (code: string | undefined) => void;
  noData: Set<string>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState(false);
  const [fromLocation, setFromLocation] = useState(false);

  const locate = async () => {
    setBusy(true);
    setError(null);
    try {
      // 위치와 가장 가까운, 최근 자료가 있는 조사 지역으로 정해요.
      const code = await locateHome(new Set([...noData, ...NOT_A_PLACE]));
      onChange(code);
      setFromLocation(true);
      setManual(false);
    } catch (err) {
      setError(LOCATE_ERROR_MSG[err instanceof LocateFailure ? err.reason : 'unavailable']);
      setManual(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="home-locator">
      {value ? (
        <div className="home-current">
          <Icon name="pin" size={18} />
          <span>
            <small>우리 동네{fromLocation ? ' (현재 위치 기준)' : ''}</small>
            <b>{regionFullName(value)}</b>
          </span>
          <button className="text-btn" onClick={() => { onChange(undefined); setFromLocation(false); }}>지우기</button>
        </div>
      ) : (
        <p className="hint-text">아직 우리 동네를 정하지 않았어요. 정하지 않아도 앱은 그대로 쓸 수 있어요.</p>
      )}
      <div className="home-actions">
        <button className="btn-primary" onClick={locate} disabled={busy}>
          {busy ? '위치 확인 중…' : value ? '현재 위치로 다시 찾기' : '현재 위치로 찾기'}
        </button>
        <button className="btn-line wide" onClick={() => setManual(!manual)}>{manual ? '닫기' : '직접 선택'}</button>
      </div>
      {error && <p className="hint-text warn">{error}</p>}
      {manual && (
        <RegionPicker
          value={value ?? ''}
          noData={noData}
          hide={NOT_A_PLACE}
          onChange={(code) => { onChange(code); setFromLocation(false); }}
        />
      )}
      <p className="notice-line"><Icon name="info" size={14} /> {HOME_LOCATION_NOTICE}</p>
    </div>
  );
}

/* ---------------- 우리 동네와 가격 차이 ---------------- */
export interface HomeCompare {
  home: string;
  priceOf: (itemId: string) => number | null;
}
export const HomeCompareContext = createContext<HomeCompare | null>(null);

function diffOf(cmp: HomeCompare | null, stat: ItemStat) {
  if (!cmp || stat.latest === null) return null;
  const homePrice = cmp.priceOf(stat.item.id);
  if (homePrice === null) return { homePrice, diff: null };
  return { homePrice, diff: Math.round(stat.latest - homePrice) };
}

/** 목록 행에 붙는 한 줄: ‘우리 동네보다 +300원’ */
export function HomeDiffInline({ stat }: { stat: ItemStat }) {
  const d = diffOf(useContext(HomeCompareContext), stat);
  if (!d) return null;
  if (d.diff === null) return <span className="home-diff flat">우리 동네 자료 없음</span>;
  if (d.diff === 0) return <span className="home-diff flat">우리 동네와 같아요</span>;
  return (
    <span className={`home-diff ${d.diff > 0 ? 'up' : 'down'}`}>
      우리 동네보다 {d.diff > 0 ? '+' : '-'}{Math.abs(d.diff).toLocaleString('ko-KR')}원
    </span>
  );
}

/** 품목 상세용 자세한 비교 */
export function HomeDiffDetail({ stat }: { stat: ItemStat }) {
  const cmp = useContext(HomeCompareContext);
  const d = diffOf(cmp, stat);
  if (!cmp || !d) return null;
  return (
    <div className="home-diff-card">
      <span>
        <small>우리 동네 ({regionFullName(cmp.home)}) 최근 가격</small>
        <b>{d.homePrice === null ? '조사 자료 없음' : won(d.homePrice)}</b>
      </span>
      {d.diff !== null && (
        <span className={`home-diff ${d.diff > 0 ? 'up' : d.diff < 0 ? 'down' : 'flat'}`}>
          {d.diff === 0 ? '같아요' : `${Math.abs(d.diff).toLocaleString('ko-KR')}원 ${d.diff > 0 ? '비싸요' : '싸요'}`}
        </span>
      )}
    </div>
  );
}

/* ---------------- 토글 스위치 ---------------- */
export function Switch({ on, disabled, onChange, label }: { on: boolean; disabled?: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`switch ${on ? 'on' : ''}`}
      disabled={disabled}
      onClick={() => onChange(!on)}
    >
      <span />
    </button>
  );
}
