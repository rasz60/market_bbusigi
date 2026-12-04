import { Fragment, useMemo, useState } from 'react';
import { AdBanner } from '../components/AdBanner';
import { LineChart, type LineSeries } from '../components/Charts';
import { DataNotice, SectionHead, scopeDescription } from '../components/Common';
import { Icon } from '../components/Icon';
import { ItemRow } from '../components/ItemRow';
import { AD_CONFIG } from '../config/ads';
import { CATEGORY_COLORS } from '../config/theme';
import { allStats, categoryIndexSeries, weekWindows, type ItemStat } from '../lib/compute';
import { categoryOf } from '../lib/data';
import { arrow, shortDate, trendClass } from '../lib/format';
import type { PriceData, Prefs } from '../lib/types';

type Sort = 'down' | 'up' | 'name';

export function Trend({ data, prefs, onOpenItem, favoriteStats, isFavorite }: {
  data: PriceData;
  prefs: Prefs;
  onOpenItem: (s: ItemStat) => void;
  favoriteStats: ItemStat[];
  isFavorite: (id: string) => boolean;
}) {
  const [cat, setCat] = useState('all');
  const [sort, setSort] = useState<Sort>('down');
  const [range, setRange] = useState<'1w' | '1m'>('1m');
  const [q, setQ] = useState('');
  const stats = useMemo(() => allStats(data, prefs), [data, prefs]);
  const win = useMemo(() => weekWindows(data.dates), [data]);

  const favOnly = cat === 'fav';
  const catCodes = cat === 'all' || favOnly ? prefs.categories : [cat];
  const fromIdx = range === '1w' ? Math.max(0, (win.thisIdx[0] ?? 0) - 1) : 0;
  // 기간 첫날 대비 변화율(%)로 보여줘요. 지수(첫날=100)에서 100을 뺀 값이에요.
  const chartSeries: LineSeries[] = catCodes.map((c) => ({
    name: categoryOf(c)?.name ?? c,
    color: CATEGORY_COLORS[c] ?? '#8b95a1',
    values: categoryIndexSeries(stats, c, fromIdx).map((v) => (v === null ? null : v - 100)),
    icon: categoryOf(c)?.emoji,
  }));
  const lastOf = (vals: (number | null)[]) => [...vals].reverse().find((v): v is number => v !== null) ?? null;
  const summary = catCodes.map((c, i) => ({ code: c, info: categoryOf(c), change: lastOf(chartSeries[i].values) }));
  const pctLabel = (v: number) => `${v > 0 ? '+' : ''}${Math.abs(v) < 0.05 ? '0' : v.toFixed(1)}%`;

  const query = q.trim();
  // 관심 상품은 관심 품목군 밖의 품목일 수도 있어서 따로 가져와요.
  const list = (favOnly ? [...favoriteStats] : stats.filter((s) => catCodes.includes(s.item.category)))
    .filter((s) => !query || s.item.name.includes(query))
    .sort((a, b) =>
      sort === 'name'
        ? a.item.name.localeCompare(b.item.name, 'ko')
        : sort === 'down'
          ? (a.change ?? 0) - (b.change ?? 0)
          : (b.change ?? 0) - (a.change ?? 0),
    );

  // 선택한 기준에서 가격 정보가 없는 품목은 목록에서 빼고 따로 알려줘요.
  const withData = new Set(stats.map((s) => s.item.id));
  const missing = favOnly ? [] : data.items.filter(
    (it) => catCodes.includes(it.category) && !withData.has(it.id) && (!query || it.name.includes(query)),
  );

  return (
    <div className="screen">
      <h1 className="screen-title">가격 추이</h1>

      <label className="search-box">
        <Icon name="search" size={18} />
        <input placeholder="품목 검색 (예: 배추)" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button onClick={() => setQ('')} aria-label="지우기"><Icon name="close" size={16} /></button>}
      </label>

      <div className="chips scroll">
        <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>전체</button>
        <button className={`chip ${favOnly ? 'on' : ''}`} onClick={() => setCat('fav')}>★ 관심 {favoriteStats.length}</button>
        {prefs.categories.map((c) => (
          <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>
            {categoryOf(c)?.name}
          </button>
        ))}
      </div>

      <section className="card">
        <div className="section-head">
          <h2><Icon name="chart" size={18} className="section-icon" />품목군별 가격 변화</h2>
          <div className="seg small">
            <button className={range === '1w' ? 'on' : ''} onClick={() => setRange('1w')}>1주</button>
            <button className={range === '1m' ? 'on' : ''} onClick={() => setRange('1m')}>1개월</button>
          </div>
        </div>
        <p className="section-sub">{range === '1w' ? '1주 전' : '1개월 전'}({shortDate(data.dates[fromIdx])})보다 평균적으로</p>
        <div className={`change-chips n${Math.min(summary.length, 3)}`}>
          {summary.map((c, i) => (
            <div key={c.code} className="change-chip" style={{ borderColor: chartSeries[i].color }}>
              <span className="cc-name"><i style={{ background: chartSeries[i].color }} />{c.info?.emoji} {c.info?.name}</span>
              <b className={trendClass(c.change)}>{c.change === null ? '-' : `${pctLabel(c.change)} ${arrow(c.change)}`}</b>
              <small>{c.change === null ? '자료 부족' : Math.abs(c.change) < 0.05 ? '변화 없음' : c.change > 0 ? '올랐어요' : '내렸어요'}</small>
            </div>
          ))}
        </div>
        <LineChart series={chartSeries} dates={data.dates.slice(fromIdx)} format={pctLabel} baseline={0} />
        <p className="caption">점선(0%)은 {shortDate(data.dates[fromIdx])} 가격이에요. 선이 점선보다 위면 그때보다 비싸진 거예요.</p>
      </section>

      <div className="seg">
        <button className={sort === 'down' ? 'on' : ''} onClick={() => setSort('down')}>하락순</button>
        <button className={sort === 'up' ? 'on' : ''} onClick={() => setSort('up')}>상승순</button>
        <button className={sort === 'name' ? 'on' : ''} onClick={() => setSort('name')}>이름순</button>
      </div>

      <section className="card list-card">
        <SectionHead title={`품목 ${list.length}개`} />
        <p className="section-sub">{scopeDescription(prefs)} · 소매가격 · 지난주 대비</p>
        {list.length === 0 && (
          <div className="empty">
            {query ? `‘${query}’와 일치하는 품목이 없어요.` : favOnly ? '아직 관심 상품이 없어요. 품목 상세에서 ☆를 눌러 추가해 보세요.' : '가격 정보가 있는 품목이 없어요.'}
          </div>
        )}
        {list.map((s, i) => (
          <Fragment key={s.item.id}>
            <ItemRow stat={s} mode={prefs.mode} favorite={isFavorite(s.item.id)} onClick={() => onOpenItem(s)} />
            {i === AD_CONFIG.listBannerAfter - 1 && list.length > AD_CONFIG.listBannerAfter && (
              <AdBanner adGroupId={AD_CONFIG.banner.trendList} label="목록 중간 배너" />
            )}
          </Fragment>
        ))}
      </section>

      {missing.length > 0 && (
        <section className="card missing">
          <p><b>가격 정보가 없는 품목 {missing.length}개</b></p>
          <p className="caption">선택한 기준에서 최근 조사 가격이 없어요: {missing.map((m) => m.name).join(', ')}</p>
        </section>
      )}

      <DataNotice data={data} />
    </div>
  );
}
