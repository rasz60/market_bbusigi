import { Fragment, useMemo, useState } from 'react';
import { AdBanner } from '../components/AdBanner';
import { DataNotice } from '../components/Common';
import { AD_CONFIG } from '../config/ads';
import { regionRanking } from '../lib/compute';
import { categoryOf, nearbyRegions, regionName } from '../lib/data';
import { arrow, pct, trendClass } from '../lib/format';
import type { PriceData, Prefs } from '../lib/types';

export function Region({ data, prefs }: { data: PriceData; prefs: Prefs }) {
  const [cat, setCat] = useState('all');
  const [onlyNearby, setOnlyNearby] = useState(prefs.mode === 'nearby');
  const ranking = useMemo(
    () => regionRanking(data, cat === 'all' ? prefs.categories : [cat]),
    [data, prefs.categories, cat],
  );
  const near = new Set(nearbyRegions(prefs.region));
  const list = onlyNearby ? ranking.filter((r) => near.has(r.code)) : ranking;

  return (
    <div className="screen">
      <h1 className="screen-title">지역 비교</h1>
      <p className="screen-sub">전국 평균을 100으로 놓고 지역별 이번 주 가격 수준을 비교해요. 낮을수록 저렴해요.</p>
      <div className="chips scroll">
        <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>전체</button>
        {prefs.categories.map((c) => (
          <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>
            {categoryOf(c)?.name}
          </button>
        ))}
      </div>
      <div className="seg">
        <button className={!onlyNearby ? 'on' : ''} onClick={() => setOnlyNearby(false)}>전국</button>
        <button className={onlyNearby ? 'on' : ''} onClick={() => setOnlyNearby(true)}>{regionName(prefs.region)} 주변</button>
      </div>
      <section className="card">
        <ol className="rank-list">
          {list.map((r, i) => (
            <Fragment key={r.code}>
              <li className={r.code === prefs.region ? 'mine' : ''}>
                <span className="no">{ranking.indexOf(r) + 1}</span>
                <span className="nm">{regionName(r.code)}{r.code === prefs.region && ' (관심 지역)'}</span>
                <span className="idx">{r.index.toFixed(1)}</span>
                <span className={`chg ${trendClass(r.change)}`}>{pct(r.change)} {arrow(r.change)}</span>
              </li>
              {i === AD_CONFIG.listBannerAfter - 1 && list.length > AD_CONFIG.listBannerAfter && (
                <li className="ad-row"><AdBanner adGroupId={AD_CONFIG.banner.regionList} label="순위 중간 배너" /></li>
              )}
            </Fragment>
          ))}
        </ol>
        <p className="caption">등락률은 해당 지역의 지난주 대비 평균 변화예요.</p>
      </section>
      <DataNotice data={data} />
    </div>
  );
}
