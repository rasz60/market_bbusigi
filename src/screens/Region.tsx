import { Fragment, useMemo, useState } from 'react';
import { AdBanner } from '../components/AdBanner';
import { DataNotice, RegionBadges, regionRowClass } from '../components/Common';
import { AD_CONFIG } from '../config/ads';
import { regionRanking } from '../lib/compute';
import { categoryOf, nearbyRegions, regionName, sidoOf } from '../lib/data';
import { arrow, pct, trendClass } from '../lib/format';
import type { PriceData, Prefs } from '../lib/types';

const fullName = (code: string) => (sidoOf(code) === regionName(code) ? regionName(code) : `${sidoOf(code)} ${regionName(code)}`);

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

      <div className="seg">
        <button className={!onlyNearby ? 'on' : ''} onClick={() => setOnlyNearby(false)}>전국</button>
        <button className={onlyNearby ? 'on' : ''} onClick={() => setOnlyNearby(true)}>{regionName(prefs.region)} 주변</button>
      </div>
      <div className="chips scroll">
        <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>전체</button>
        {prefs.categories.map((c) => (
          <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>
            {categoryOf(c)?.name}
          </button>
        ))}
      </div>

      <section className="card">
        <div className="index-explain">
          <b>가격 수준 지수</b>
          <span>전국 평균 = 100 · 낮을수록 저렴 · 원 단위 아님</span>
        </div>
        <div className="rank-head">
          <span className="no">순위</span>
          <span className="nm">지역</span>
          <span className="idx">지수</span>
          <span className="chg">지난주 대비</span>
        </div>
        {list.length === 0 && <div className="empty">비교할 지역 데이터가 없어요.</div>}
        <ol className="rank-list">
          {list.map((r, i) => (
            <Fragment key={r.code}>
              <li className={regionRowClass(r.code, prefs)}>
                <span className="no">{ranking.indexOf(r) + 1}</span>
                <span className="nm">{fullName(r.code)}<RegionBadges code={r.code} prefs={prefs} /></span>
                <span className="idx">{r.index.toFixed(1)}</span>
                <span className={`chg ${trendClass(r.change)}`}>{pct(r.change)} {arrow(r.change)}</span>
              </li>
              {i === AD_CONFIG.listBannerAfter - 1 && list.length > AD_CONFIG.listBannerAfter && (
                <li className="ad-row"><AdBanner adGroupId={AD_CONFIG.banner.regionList} label="순위 중간 배너" /></li>
              )}
            </Fragment>
          ))}
        </ol>
        <p className="caption">각 품목의 이번 주 평균 소매가격을 전국 평균과 비교해 평균낸 값이에요. 지난주 대비는 그 지역 가격의 평균 변화율이에요.</p>
      </section>
      <DataNotice data={data} />
    </div>
  );
}
