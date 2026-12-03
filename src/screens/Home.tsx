import { useMemo } from 'react';
import { AdBanner } from '../components/AdBanner';
import { DataNotice, SectionHead, scopeDescription, scopeLabel } from '../components/Common';
import { Icon } from '../components/Icon';
import { PriceRow } from '../components/ItemRow';
import { TargetAlertCard } from '../components/UserItems';
import { AD_CONFIG } from '../config/ads';
import type { PriceTarget } from '../lib/targets';
import { allStats, categoryChange, weekWindows, type ItemStat } from '../lib/compute';
import { categoryOf } from '../lib/data';
import { arrow, koreanDate, pct, shortDate, trendClass } from '../lib/format';
import type { PriceData, Prefs } from '../lib/types';

export function Home({ data, prefs, onOpenItem, onGo, favoriteStats, targetHits, onAckTargets }: {
  data: PriceData;
  prefs: Prefs;
  onOpenItem: (s: ItemStat) => void;
  onGo: (tab: 'trend' | 'region' | 'settings') => void;
  favoriteStats: ItemStat[];
  targetHits: { stat: ItemStat; target: PriceTarget }[];
  onAckTargets: () => void;
}) {
  const stats = useMemo(() => allStats(data, prefs), [data, prefs]);
  const win = useMemo(() => weekWindows(data.dates), [data]);
  const overall = categoryChange(stats);
  const cats = prefs.categories.map((c) => ({ code: c, info: categoryOf(c), change: categoryChange(stats, c) }));
  // 변동 폭이 큰 품목부터 보여줘요.
  const majors = [...stats].sort((a, b) => Math.abs(b.change ?? 0) - Math.abs(a.change ?? 0)).slice(0, 8);

  return (
    <div className="screen home">
      {targetHits.length > 0 && <TargetAlertCard hits={targetHits} onOpen={onOpenItem} onAck={onAckTargets} />}
      <section className="hero-card">
        <div className="hero-scope">
          <Icon name="pin" size={14} /> {scopeLabel(prefs)} · 소매가격
        </div>
        <p className="hero-label">이번 주 장보기 물가</p>
        {overall === null ? (
          <p className="hero-value flat">비교할 데이터가 부족해요</p>
        ) : (
          <p className={`hero-value ${trendClass(overall)}`}>
            {pct(overall)} <span className="hero-arrow">{arrow(overall)}</span>
          </p>
        )}
        <p className="hero-meta">
          지난주 대비 ({shortDate(win.thisStart)} ~ {shortDate(win.last)} 기준)
        </p>
        <span className="hero-art" aria-hidden>🧺</span>
      </section>

      <section className={`cat-row n${Math.min(cats.length, 3)}`}>
        {cats.map((c) => (
          <div key={c.code} className="cat-card">
            <span className="cat-emoji">{c.info?.emoji}</span>
            <span className="cat-name">{c.info?.name}</span>
            <span className={`cat-change ${trendClass(c.change)}`}>
              {pct(c.change)} {arrow(c.change)}
            </span>
          </div>
        ))}
      </section>

      <AdBanner adGroupId={AD_CONFIG.banner.homeTop} label="홈 상단 배너" />

      <section className="card">
        <SectionHead title="내 관심 상품" icon="check" action={favoriteStats.length ? '관리' : undefined} onAction={() => onGo('settings')} />
        {favoriteStats.length === 0 ? (
          <p className="empty small">품목을 눌러 상세 화면에서 ☆를 누르면 여기에 모아 볼 수 있어요. 희망가를 정해 두면 그 가격 이하일 때 알려드려요.</p>
        ) : (
          <div className="price-list">
            {favoriteStats.map((s) => (
              <PriceRow key={s.item.id} stat={s} mode={prefs.mode} onClick={() => onOpenItem(s)} />
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <SectionHead title="주요 품목 가격" icon="chart" action="전체보기" onAction={() => onGo('trend')} />
        <p className="section-sub">{scopeDescription(prefs)} · 지난주 평균 대비</p>
        {majors.length === 0 ? (
          <div className="empty">관심 품목의 가격 정보가 아직 없어요.</div>
        ) : (
          <div className="price-list">
            {majors.map((s) => (
              <PriceRow key={s.item.id} stat={s} mode={prefs.mode} onClick={() => onOpenItem(s)} />
            ))}
          </div>
        )}
      </section>

      <button className="card link-card" onClick={() => onGo('region')}>
        <Icon name="map" size={20} />
        <span>
          <b>다른 지역과 비교해 볼까요?</b>
          <small>전국 평균 대비 지역별 가격 수준</small>
        </span>
        <Icon name="right" size={18} />
      </button>

      <AdBanner adGroupId={AD_CONFIG.banner.homeBottom} label="홈 하단 배너" />

      <p className="survey-line">
        조사일 {koreanDate(win.last)} · 출처 한국농수산식품유통공사(공공데이터포털)
      </p>
      <DataNotice data={data} />
    </div>
  );
}
