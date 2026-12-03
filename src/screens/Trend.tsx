import { Fragment, useMemo, useState } from 'react';
import { AdBanner } from '../components/AdBanner';
import { DataNotice } from '../components/Common';
import { ItemRow } from '../components/ItemRow';
import { AD_CONFIG } from '../config/ads';
import { allStats, type ItemStat } from '../lib/compute';
import { categoryOf } from '../lib/data';
import type { PriceData, Prefs } from '../lib/types';

type Sort = 'down' | 'up' | 'name';

export function Trend({ data, prefs, onOpenItem }: { data: PriceData; prefs: Prefs; onOpenItem: (s: ItemStat) => void }) {
  const [cat, setCat] = useState('all');
  const [sort, setSort] = useState<Sort>('down');
  const [q, setQ] = useState('');
  const stats = useMemo(() => allStats(data, prefs), [data, prefs]);

  const list = stats
    .filter((s) => cat === 'all' || s.item.category === cat)
    .filter((s) => !q || s.item.name.includes(q.trim()))
    .sort((a, b) =>
      sort === 'name'
        ? a.item.name.localeCompare(b.item.name, 'ko')
        : sort === 'down'
          ? (a.change ?? 0) - (b.change ?? 0)
          : (b.change ?? 0) - (a.change ?? 0),
    );

  return (
    <div className="screen">
      <h1 className="screen-title">가격 추이</h1>
      <input className="search" placeholder="품목 검색 (예: 배추)" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips scroll">
        <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>전체</button>
        {prefs.categories.map((c) => (
          <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>
            {categoryOf(c)?.emoji} {categoryOf(c)?.name}
          </button>
        ))}
      </div>
      <div className="seg">
        <button className={sort === 'down' ? 'on' : ''} onClick={() => setSort('down')}>많이 내린 순</button>
        <button className={sort === 'up' ? 'on' : ''} onClick={() => setSort('up')}>많이 오른 순</button>
        <button className={sort === 'name' ? 'on' : ''} onClick={() => setSort('name')}>이름순</button>
      </div>
      <section className="card list-card">
        {list.length === 0 && <div className="empty">해당하는 품목이 없어요</div>}
        {list.map((s, i) => (
          <Fragment key={s.item.id}>
            <ItemRow stat={s} mode={prefs.mode} onClick={() => onOpenItem(s)} />
            {i === AD_CONFIG.listBannerAfter - 1 && list.length > AD_CONFIG.listBannerAfter && (
              <AdBanner adGroupId={AD_CONFIG.banner.trendList} label="목록 중간 배너" />
            )}
          </Fragment>
        ))}
      </section>
      <DataNotice data={data} />
    </div>
  );
}
