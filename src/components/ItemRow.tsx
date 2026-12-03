import { Sparkline } from './Charts';
import type { ItemStat } from '../lib/compute';
import { categoryOf, regionName } from '../lib/data';
import { arrow, pct, trendClass, won } from '../lib/format';
import type { ViewMode } from '../lib/types';

export function ItemRow({ stat, mode, onClick }: { stat: ItemStat; mode: ViewMode; onClick: () => void }) {
  const { item, latest, change, vsPeriod, values, latestRegion } = stat;
  const color = (change ?? 0) > 0 ? '#f04452' : '#3182f6';
  const hint =
    vsPeriod === null ? null : vsPeriod <= -5 ? ['good', '평소보다 저렴'] : vsPeriod >= 5 ? ['bad', '평소보다 비쌈'] : null;
  return (
    <button className="item-row" onClick={onClick}>
      <span className="icon">{categoryOf(item.category)?.emoji}</span>
      <span className="info">
        <span className="name">{item.name}</span>
        <span className="unit">
          {item.variety && `${item.variety} · `}{item.unit}
          {mode === 'lowest' && latestRegion && ` · ${regionName(latestRegion)}`}
        </span>
        {hint && <span className={`hint ${hint[0]}`}>{hint[1]}</span>}
      </span>
      <Sparkline values={values.slice(-15)} color={color} />
      <span className="price">
        <span className="now">{won(latest)}</span>
        <span className={`chg ${trendClass(change)}`}>{arrow(change)} {pct(change)}</span>
      </span>
    </button>
  );
}
