import type { ReactNode } from 'react';
import { BRAND } from '../config/brand';
import { josa, koreanDate } from '../lib/format';
import type { PriceData, Prefs } from '../lib/types';
import { regionName } from '../lib/data';
import { Icon, type IconName } from './Icon';

export const MODE_LABEL: Record<Prefs['mode'], string> = {
  region: '관심 지역만',
  nearby: '주변 지역 포함',
  lowest: '전국 최저가',
};

export function scopeLabel(prefs: Prefs) {
  if (prefs.mode === 'lowest') return '전국 최저가';
  if (prefs.mode === 'nearby') return `${regionName(prefs.region)} 주변`;
  return regionName(prefs.region);
}

export function scopeDescription(prefs: Prefs) {
  if (prefs.mode === 'lowest') return '전국 조사 지역 중 가장 낮은 조사 가격';
  if (prefs.mode === 'nearby') return `${josa(regionName(prefs.region), '과', '와')} 주변 조사 지역의 평균 가격`;
  return `${regionName(prefs.region)} 조사 가격`;
}

export function AppHeader({ prefs, onRegionClick, onHomeClick, onSettingsClick }: {
  prefs: Prefs;
  onRegionClick: () => void;
  onHomeClick: () => void;
  onSettingsClick: () => void;
}) {
  return (
    <header className="app-header">
      <div className="brand">
        <img src={BRAND.logoUrl} alt="" width={26} height={26} />
        <span>{BRAND.appName}</span>
      </div>
      <div className="header-actions">
        <button className="scope-chip" onClick={onRegionClick} aria-label={`관심 지역 기준: ${scopeLabel(prefs)}. 바꾸기`}>
          {scopeLabel(prefs)} <Icon name="down" size={14} />
        </button>
        {prefs.home && (
          <button className="home-chip" onClick={onHomeClick} aria-label={`우리 동네: ${regionName(prefs.home)}`}>
            <Icon name="home" size={13} stroke={2.4} /> {regionName(prefs.home)}
          </button>
        )}
        <button className="icon-btn" onClick={onSettingsClick} aria-label="설정">
          <Icon name="gear" size={20} />
        </button>
      </div>
    </header>
  );
}

export function SectionHead({ title, icon, action, onAction }: {
  title: string;
  icon?: IconName;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="section-head">
      <h2>{icon && <Icon name={icon} size={18} className="section-icon" />}{title}</h2>
      {action && (
        <button className="more" onClick={onAction}>
          {action} <Icon name="right" size={14} />
        </button>
      )}
    </div>
  );
}

/** 상단 고정 안내: 예시 데이터이거나, 최신 수집에 실패해 지난 데이터를 보여줄 때 */
export function DataStatusBanner({ data }: { data: PriceData }) {
  if (data.isMock) return <div className="status-banner warn">예시 데이터예요 · 실제 조사 가격이 아니에요</div>;
  const last = data.dates[data.dates.length - 1];
  if (data.collectFailedAt && last)
    return <div className="status-banner">최신 가격을 가져오지 못해 {koreanDate(last)} 조사 기준으로 보여드려요</div>;
  return null;
}

export function DataNotice({ data }: { data: PriceData }) {
  const last = data.dates[data.dates.length - 1];
  return (
    <footer className="data-notice">
      <p><b>데이터 안내</b></p>
      <p>출처: 공공데이터포털 「한국농수산식품유통공사 지역별 품목별 도·소매 가격정보」</p>
      <p>모든 가격은 <b>소매가격</b>이며 {last ? `${koreanDate(last)} 조사` : '최근 조사'} 기준이에요. 실제 판매 가격과 다를 수 있어요.</p>
      <p>전국 최저가는 실제 매장 최저가가 아니라 조사 데이터 중 가장 낮은 가격이에요.</p>
      <p>이 서비스는 정보만 제공하며 상품 판매나 구매 중개를 하지 않아요.</p>
    </footer>
  );
}

function StateScreen({ icon, title, desc, action }: { icon: IconName; title: string; desc: ReactNode; action?: ReactNode }) {
  return (
    <div className="state-screen">
      <div className="state-icon"><Icon name={icon} size={28} /></div>
      <h1>{title}</h1>
      <p>{desc}</p>
      {action}
    </div>
  );
}

export function UnavailableNotice({ onRetry }: { onRetry: () => void }) {
  return (
    <StateScreen
      icon="info"
      title="지금은 물가 정보를 조회하기 어려워요"
      desc={<>공공데이터 제공 기관에서 가격 정보를 가져오지 못했어요.<br />데이터가 수집되면 자동으로 다시 보여드릴게요.</>}
      action={<button className="btn-weak" onClick={onRetry}>다시 시도</button>}
    />
  );
}

export function ErrorNotice({ onRetry }: { onRetry: () => void }) {
  return (
    <StateScreen
      icon="refresh"
      title="정보를 불러오지 못했어요"
      desc={<>네트워크 연결을 확인한 뒤 다시 시도해 주세요.</>}
      action={<button className="btn-weak" onClick={onRetry}>다시 시도</button>}
    />
  );
}

export function LoadingSkeleton() {
  return (
    <div className="skeleton" aria-label="불러오는 중">
      <div className="sk sk-hero" />
      <div className="sk-row">
        <div className="sk sk-card" />
        <div className="sk sk-card" />
        <div className="sk sk-card" />
      </div>
      <div className="sk sk-list" />
    </div>
  );
}

export function EmptyState({ text }: { text: string }) {
  return <div className="empty">{text}</div>;
}

export type Tab = 'home' | 'trend' | 'region' | 'settings';

export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const items: { id: Tab; icon: IconName; label: string }[] = [
    { id: 'home', icon: 'home', label: '홈' },
    { id: 'trend', icon: 'chart', label: '가격 추이' },
    { id: 'region', icon: 'pin', label: '지역 비교' },
    { id: 'settings', icon: 'gear', label: '설정' },
  ];
  return (
    <nav className="bottom-nav">
      {items.map((it) => (
        <button key={it.id} className={tab === it.id ? 'on' : ''} onClick={() => onChange(it.id)}>
          <Icon name={it.icon} size={22} />
          <span>{it.label}</span>
        </button>
      ))}
    </nav>
  );
}

/** 순위 목록에서 관심 지역(강조)·우리 동네(보조) 표시용 */
export function regionRowClass(code: string, prefs: Prefs) {
  return [code === prefs.region ? 'mine' : '', code === prefs.home ? 'home' : ''].filter(Boolean).join(' ');
}
export function RegionBadges({ code, prefs }: { code: string; prefs: Prefs }) {
  return (
    <>
      {code === prefs.region && <em className="badge">관심</em>}
      {code === prefs.home && <em className="badge home">우리 동네</em>}
    </>
  );
}
