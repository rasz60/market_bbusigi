import { BRAND } from '../config/brand';
import { koreanDate } from '../lib/format';
import type { PriceData, Prefs } from '../lib/types';
import { regionName } from '../lib/data';

export const MODE_LABEL: Record<Prefs['mode'], string> = {
  region: '관심 지역만',
  nearby: '관심 지역 + 주변',
  lowest: '전국 최저가',
};

export function scopeLabel(prefs: Prefs) {
  if (prefs.mode === 'lowest') return '전국 최저가';
  if (prefs.mode === 'nearby') return `${regionName(prefs.region)} 주변`;
  return regionName(prefs.region);
}

export function AppHeader({ prefs, onScopeClick }: { prefs: Prefs; onScopeClick: () => void }) {
  return (
    <header className="app-header">
      <div className="brand">
        <img src={BRAND.logoUrl} alt="" width={28} height={28} />
        <span>{BRAND.appName}</span>
      </div>
      <button className="scope-chip" onClick={onScopeClick}>
        📍 {scopeLabel(prefs)} <span className="caret">▾</span>
      </button>
    </header>
  );
}

export function MockNotice({ data }: { data: PriceData }) {
  if (data.isMock) return <div className="mock-notice">예시 데이터로 보여주는 화면이에요 · 실제 가격 아님</div>;
  const last = data.dates[data.dates.length - 1];
  if (data.collectFailedAt && last)
    return <div className="mock-notice">최신 가격을 가져오지 못해 {koreanDate(last)} 조사 기준 정보를 보여드려요</div>;
  return null;
}

export function UnavailableNotice() {
  return (
    <div className="unavailable">
      <div className="emoji">🧺</div>
      <h1>지금은 물가 정보를 조회하기 어려워요</h1>
      <p>공공데이터 제공 기관에서 가격 정보를 가져오지 못했어요.<br />데이터가 수집되면 자동으로 다시 보여드릴게요.</p>
      <button onClick={() => location.reload()}>다시 시도</button>
    </div>
  );
}

export function DataNotice({ data }: { data: PriceData }) {
  const last = data.dates[data.dates.length - 1];
  return (
    <footer className="data-notice">
      <p><b>공공데이터 활용 안내</b></p>
      <p>이 서비스는 공공데이터포털에서 제공하는 「한국농수산식품유통공사 지역별 품목별 도·소매 가격정보」를 활용해 만든 정보 제공 서비스예요.</p>
      <p>표시 가격은 조사 가격(소매, {last ? koreanDate(last) : '-'} 조사 기준)이며 실제 판매 가격과 다를 수 있어요. 상품 판매나 구매 중개는 하지 않아요.</p>
    </footer>
  );
}

export type Tab = 'home' | 'trend' | 'region' | 'settings';

export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const items: { id: Tab; icon: string; label: string }[] = [
    { id: 'home', icon: '🏠', label: '홈' },
    { id: 'trend', icon: '📈', label: '가격 추이' },
    { id: 'region', icon: '📍', label: '지역 비교' },
    { id: 'settings', icon: '⚙️', label: '설정' },
  ];
  return (
    <nav className="bottom-nav">
      {items.map((it) => (
        <button key={it.id} className={tab === it.id ? 'on' : ''} onClick={() => onChange(it.id)}>
          <span className="ico">{it.icon}</span>
          <span>{it.label}</span>
        </button>
      ))}
    </nav>
  );
}
