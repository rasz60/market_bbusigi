import { useMemo, useState } from 'react';
import { AdBanner } from '../components/AdBanner';
import { LineChart, Legend, type LineSeries } from '../components/Charts';
import { DataNotice, scopeLabel } from '../components/Common';
import { ItemRow } from '../components/ItemRow';
import { AD_CONFIG } from '../config/ads';
import { CATEGORY_COLORS } from '../config/theme';
import { allStats, categoryChange, categoryIndexSeries, regionRanking, weekWindows, type ItemStat } from '../lib/compute';
import { categoryOf, regionName } from '../lib/data';
import { arrow, koreanDate, pct, trendClass } from '../lib/format';
import type { PriceData, Prefs } from '../lib/types';

export function Home({ data, prefs, onOpenItem, onGo }: {
  data: PriceData;
  prefs: Prefs;
  onOpenItem: (s: ItemStat) => void;
  onGo: (tab: 'trend' | 'region') => void;
}) {
  const [range, setRange] = useState<'1w' | '1m'>('1w');
  const [regionCat, setRegionCat] = useState<string>('all');

  const stats = useMemo(() => allStats(data, prefs), [data, prefs]);
  const win = useMemo(() => weekWindows(data.dates), [data]);
  const overall = categoryChange(stats);
  const cats = prefs.categories.map((c) => ({ code: c, info: categoryOf(c), change: categoryChange(stats, c) }));
  const downs = cats.filter((c) => (c.change ?? 0) < 0).map((c) => c.info?.name);
  const ups = cats.filter((c) => (c.change ?? 0) > 0).map((c) => c.info?.name);

  const fromIdx = range === '1w' ? Math.max(0, (win.thisIdx[0] ?? 0) - 1) : 0;
  const chartSeries: LineSeries[] = cats.map((c) => ({
    name: c.info?.name ?? c.code,
    color: CATEGORY_COLORS[c.code] ?? '#8b95a1',
    values: categoryIndexSeries(stats, c.code, fromIdx),
  }));

  const ranking = useMemo(
    () => regionRanking(data, regionCat === 'all' ? prefs.categories : [regionCat]),
    [data, prefs.categories, regionCat],
  );
  const myRank = ranking.findIndex((r) => r.code === prefs.region);

  const sorted = [...stats].filter((s) => s.change !== null).sort((a, b) => a.change! - b.change!);
  const topDown = sorted.slice(0, 2).filter((s) => s.change! < 0);
  const topUp = sorted.slice(-1).filter((s) => s.change! > 0);
  const movers = [...stats].sort((a, b) => Math.abs(b.change ?? 0) - Math.abs(a.change ?? 0)).slice(0, 6);

  return (
    <div className="screen home">
      <section className="hero">
        <div className="date-chip">🗓 {koreanDate(win.thisStart)} ~ {koreanDate(win.last)} 기준 · {scopeLabel(prefs)}</div>
        <h1>
          이번 주 장보기 물가,<br />
          {overall === null ? (
            '아직 비교할 데이터가 없어요'
          ) : Math.abs(overall) < 0.05 ? (
            '지난주와 비슷해요'
          ) : (
            <>지난주보다 <em className={trendClass(overall)}>{Math.abs(overall).toFixed(1)}%</em> {overall > 0 ? '올랐어요' : '내렸어요'}</>
          )}
        </h1>
        <p className="hero-sub">
          {downs.length > 0 && `${downs.join('·')}${ups.length ? '는 내렸지만' : '가 내렸어요'}`}
          {downs.length > 0 && ups.length > 0 && ', '}
          {ups.length > 0 && `${ups.join('·')}${downs.length ? '는 올랐어요' : '가 올랐어요'}`}
        </p>
        <div className="hero-art" aria-hidden>🧺</div>
      </section>

      <section className="cat-grid">
        {cats.map((c) => (
          <div key={c.code} className="cat-card">
            <div className="cat-name">{c.info?.emoji} {c.info?.name}</div>
            <div className={`cat-change ${trendClass(c.change)}`}>{pct(c.change)} {arrow(c.change)}</div>
            <div className="cat-sub">지난주 대비</div>
          </div>
        ))}
        <div className="cat-card total">
          <div className="cat-name">🧺 전체 평균</div>
          <div className={`cat-change ${trendClass(overall)}`}>{pct(overall)} {arrow(overall)}</div>
          <div className="cat-sub">지난주 대비</div>
        </div>
      </section>

      <AdBanner adGroupId={AD_CONFIG.banner.homeTop} label="홈 상단 배너" />

      <section className="card">
        <div className="card-head">
          <h2>📊 품목별 가격 추이</h2>
          <div className="seg small">
            <button className={range === '1w' ? 'on' : ''} onClick={() => setRange('1w')}>1주</button>
            <button className={range === '1m' ? 'on' : ''} onClick={() => setRange('1m')}>1개월</button>
          </div>
        </div>
        <Legend series={chartSeries} />
        <LineChart series={chartSeries} dates={data.dates.slice(fromIdx)} format={(v) => v.toFixed(0)} />
        <p className="caption">기간 첫날 가격을 100으로 놓고 부류별 평균 변화를 보여줘요.</p>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>📍 지역별 가격 비교</h2>
          <button className="more" onClick={() => onGo('region')}>더보기 ›</button>
        </div>
        <div className="chips scroll">
          <button className={`chip ${regionCat === 'all' ? 'on' : ''}`} onClick={() => setRegionCat('all')}>전체</button>
          {prefs.categories.map((c) => (
            <button key={c} className={`chip ${regionCat === c ? 'on' : ''}`} onClick={() => setRegionCat(c)}>
              {categoryOf(c)?.name}
            </button>
          ))}
        </div>
        <ol className="rank-list">
          {ranking.slice(0, 3).map((r, i) => (
            <li key={r.code} className={r.code === prefs.region ? 'mine' : ''}>
              <span className="no">{i + 1}</span>
              <span className="nm">{regionName(r.code)}</span>
              <span className="idx">{r.index.toFixed(1)}</span>
              <span className={`chg ${trendClass(r.change)}`}>{pct(r.change)} {arrow(r.change)}</span>
            </li>
          ))}
          {myRank >= 3 && (
            <>
              <li className="gap">⋯</li>
              <li className="mine">
                <span className="no">{myRank + 1}</span>
                <span className="nm">{regionName(prefs.region)} (관심 지역)</span>
                <span className="idx">{ranking[myRank].index.toFixed(1)}</span>
                <span className={`chg ${trendClass(ranking[myRank].change)}`}>
                  {pct(ranking[myRank].change)} {arrow(ranking[myRank].change)}
                </span>
              </li>
            </>
          )}
        </ol>
        <p className="caption">※ 전국 평균을 100으로 환산한 가격 수준이에요. 낮을수록 저렴해요.</p>
      </section>

      {(topDown.length > 0 || topUp.length > 0) && (
        <section className="card">
          <h2>💡 이런 점을 확인해보세요</h2>
          <div className="insights">
            {[...topDown, ...topUp].map((s) => (
              <button key={s.item.id} className="insight" onClick={() => onOpenItem(s)}>
                <span className="emoji">{categoryOf(s.item.category)?.emoji}</span>
                <span>
                  <b>{s.item.name} {s.change! < 0 ? '가격 하락' : '가격 상승'}</b>
                  <small>
                    지난주보다 <span className={trendClass(s.change)}>{pct(s.change)}</span>{' '}
                    {s.change! < 0 ? '내렸어요.' : '올랐어요.'}
                  </small>
                </span>
                <span className="go">›</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="card list-card">
        <div className="card-head">
          <h2>🛒 관심 품목 가격</h2>
          <button className="more" onClick={() => onGo('trend')}>전체 보기 ›</button>
        </div>
        {movers.map((s) => (
          <ItemRow key={s.item.id} stat={s} mode={prefs.mode} onClick={() => onOpenItem(s)} />
        ))}
      </section>

      <AdBanner adGroupId={AD_CONFIG.banner.homeBottom} label="홈 하단 배너" />

      <DataNotice data={data} />
    </div>
  );
}
