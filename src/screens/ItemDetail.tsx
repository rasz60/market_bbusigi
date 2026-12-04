import { showInAppBack } from '../lib/back';
import { Fragment, useMemo } from 'react';
import { AdBanner } from '../components/AdBanner';
import { LineChart } from '../components/Charts';
import { RegionBadges, regionRowClass, scopeLabel } from '../components/Common';
import { Icon } from '../components/Icon';
import { FavoriteButton, TargetEditor } from '../components/UserItems';
import { HomeDiffDetail } from '../components/HomeFields';
import { AD_CONFIG } from '../config/ads';
import type { PriceTarget } from '../lib/targets';
import type { ItemStat } from '../lib/compute';
import { REGIONS, categoryOf, regionName } from '../lib/data';
import { arrow, pct, trendClass, won } from '../lib/format';
import type { PriceData, Prefs } from '../lib/types';

export function ItemDetail({ data, prefs, stat, favorite, onToggleFavorite, target, onSaveTarget, onRemoveTarget, onClose }: {
  data: PriceData;
  prefs: Prefs;
  stat: ItemStat;
  favorite: boolean;
  onToggleFavorite: () => void;
  target: PriceTarget | undefined;
  onSaveTarget: (price: number, region: string) => boolean;
  onRemoveTarget: () => void;
  onClose: () => void;
}) {
  const { item } = stat;
  const valid = stat.values.filter((v): v is number => v !== null);
  const min = valid.length ? Math.min(...valid) : null;
  const max = valid.length ? Math.max(...valid) : null;

  // 지역별 최근 조사 가격
  const byRegion = useMemo(() => {
    return REGIONS.map((r) => {
      const arr = data.series[r.code]?.[item.id] ?? [];
      for (let i = arr.length - 1; i >= 0; i--) if (arr[i] !== null) return { code: r.code, price: arr[i] as number };
      return null;
    })
      .filter((x): x is { code: string; price: number } => x !== null)
      .sort((a, b) => a.price - b.price);
  }, [data, item.id]);
  // 상위 5개 + 순위 밖이면 관심 지역·우리 동네도 보여주고, 건너뛴 구간은 ⋯로 표시해요.
  const shown = [...new Set([
    ...byRegion.slice(0, 5).map((_, i) => i),
    ...[prefs.region, prefs.home].map((c) => byRegion.findIndex((r) => r.code === c)).filter((i) => i >= 0),
  ])].sort((a, b) => a - b);

  return (
    <div className="detail">
      <div className="detail-top">
        {showInAppBack() ? <button className="icon-btn" onClick={onClose} aria-label="뒤로"><Icon name="back" size={22} /></button> : <span className="icon-btn" aria-hidden />}
        <span>{categoryOf(item.category)?.name}</span>
        <FavoriteButton on={favorite} onToggle={onToggleFavorite} />
      </div>
      <div className="screen">
        <div className="detail-head">
          <span className="icon big">{categoryOf(item.category)?.emoji}</span>
          <div>
            <h1>{item.name}</h1>
            <p>{[item.variety, item.grade, item.unit].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        <div className="detail-price">
          <b>{won(stat.latest)}</b>
          <span className={trendClass(stat.change)}>지난주보다 {pct(stat.change)} {arrow(stat.change)}</span>
          <small>
            {scopeLabel(prefs)} 기준 · 소매가격
            {prefs.mode === 'lowest' && stat.latestRegion && ` · 최저가 지역 ${regionName(stat.latestRegion)}`}
          </small>
        </div>
        <HomeDiffDetail stat={stat} />

        <section className="card">
          <h2 className="card-title">최근 가격 (원)</h2>
          <LineChart
            series={[{ name: item.name, color: '#3182f6', values: stat.values }]}
            dates={data.dates}
            format={(v) => (v >= 10000 ? `${(v / 10000).toFixed(1)}만` : Math.round(v).toLocaleString())}
          />
          <div className="stat-grid">
            <div><small>이번 주 평균</small><b>{won(stat.thisAvg)}</b></div>
            <div><small>지난주 평균</small><b>{won(stat.prevAvg)}</b></div>
            <div><small>기간 최저</small><b>{won(min)}</b></div>
            <div><small>기간 최고</small><b>{won(max)}</b></div>
          </div>
        </section>

        <TargetEditor data={data} stat={stat} target={target} defaultRegion={prefs.region} onSave={onSaveTarget} onRemove={onRemoveTarget} />

        <AdBanner adGroupId={AD_CONFIG.banner.itemDetail} label="품목 상세 배너" />

        <section className="card">
          <h2 className="card-title">지역별 최근 조사 가격</h2>
          <ol className="rank-list">
            {shown.map((idx, k) => {
              const r = byRegion[idx];
              return (
                <Fragment key={r.code}>
                  {k > 0 && idx - shown[k - 1] > 1 && <li className="gap">⋯</li>}
                  <li className={regionRowClass(r.code, prefs)}>
                    <span className="no">{idx + 1}</span>
                    <span className="nm">{regionName(r.code)}<RegionBadges code={r.code} prefs={prefs} /></span>
                    <span className="idx wide">{won(r.price)}</span>
                  </li>
                </Fragment>
              );
            })}
          </ol>
          <p className="caption">각 지역의 가장 최근 조사일 가격이에요. 조사일이 지역마다 다를 수 있어요.</p>
        </section>
      </div>
    </div>
  );
}
