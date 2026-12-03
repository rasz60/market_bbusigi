import { Sparkline } from './Charts';
import { HomeDiffInline } from './HomeFields';
import type { ItemStat } from '../lib/compute';
import { categoryOf, regionName } from '../lib/data';
import { arrow, pct, trendClass, won } from '../lib/format';
import type { ViewMode } from '../lib/types';

function unitLine(stat: ItemStat, mode: ViewMode) {
  const { item, latestRegion } = stat;
  const parts = [item.variety, item.unit].filter(Boolean);
  if (mode === 'lowest' && latestRegion) parts.push(`최저 ${regionName(latestRegion)}`);
  return parts.join(' · ');
}

/** 홈의 간단한 가격 행: 아이콘 · 품목(단위) · 가격 · 등락 */
export function PriceRow({ stat, mode, onClick }: { stat: ItemStat; mode: ViewMode; onClick: () => void }) {
  return (
    <button className="price-row" onClick={onClick}>
      <span className="row-emoji">{categoryOf(stat.item.category)?.emoji}</span>
      <span className="row-main">
        <span className="row-name">{stat.item.name}</span>
        <span className="row-unit">{unitLine(stat, mode)}</span>
      </span>
      <span className="row-price">{won(stat.latest)}<HomeDiffInline stat={stat} /></span>
      <span className={`row-chg ${trendClass(stat.change)}`}>{pct(stat.change)} {arrow(stat.change)}</span>
    </button>
  );
}

/** 가격 추이 목록 행: 기간 그래프 포함 */
export function ItemRow({ stat, mode, favorite, onClick }: { stat: ItemStat; mode: ViewMode; favorite?: boolean; onClick: () => void }) {
  const { change, vsPeriod, values } = stat;
  const color = trendClass(change) === 'up' ? '#f04452' : trendClass(change) === 'down' ? '#3182f6' : '#8b95a1';
  const hint =
    vsPeriod === null ? null : vsPeriod <= -5 ? ['good', '평소보다 저렴'] : vsPeriod >= 5 ? ['bad', '평소보다 비쌈'] : null;
  return (
    <button className="item-row" onClick={onClick}>
      <span className="icon">{categoryOf(stat.item.category)?.emoji}</span>
      <span className="info">
        <span className="name">{stat.item.name}{favorite && <em className="fav-mark" aria-label="관심 상품">★</em>}</span>
        <span className="unit">{unitLine(stat, mode)}</span>
        {hint && <span className={`hint ${hint[0]}`}>{hint[1]}</span>}
      </span>
      <Sparkline values={values.slice(-15)} color={color} />
      <span className="price">
        <span className="now">{won(stat.latest)}</span>
        <span className={`chg ${trendClass(change)}`}>{pct(change)} {arrow(change)}</span>
        <HomeDiffInline stat={stat} />
      </span>
    </button>
  );
}
