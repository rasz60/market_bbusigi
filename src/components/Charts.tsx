import { shortDate } from '../lib/format';

export function Sparkline({ values, color, width = 56, height = 28 }: {
  values: (number | null)[];
  color: string;
  width?: number;
  height?: number;
}) {
  const pts = values.map((v, i) => [i, v] as const).filter(([, v]) => v !== null) as [number, number][];
  if (pts.length < 2) return <svg width={width} height={height} />;
  const ys = pts.map(([, v]) => v);
  const min = Math.min(...ys);
  const max = Math.max(...ys);
  const n = values.length - 1;
  const d = pts
    .map(([i, v], k) => {
      const x = (i / n) * width;
      const y = max === min ? height / 2 : height - 3 - ((v - min) / (max - min)) * (height - 6);
      return `${k ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={width} height={height} className="spark" aria-hidden>
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export interface LineSeries {
  name: string;
  color: string;
  values: (number | null)[];
}

/** 간단한 다중 선 그래프 (외부 라이브러리 없이 SVG로 그려요) */
export function LineChart({ series, dates, height = 180, format = (v: number) => v.toFixed(0), baseline }: {
  series: LineSeries[];
  dates: string[];
  height?: number;
  format?: (v: number) => string;
  /** 기준선 (예: 변화율 0%). 항상 보이도록 범위에 포함하고 점선으로 강조해요. */
  baseline?: number;
}) {
  const W = 340;
  const H = height;
  const padL = 40, padR = 10, padT = 10, padB = 24;
  const all = series.flatMap((s) => s.values).filter((v): v is number => v !== null);
  if (!all.length || dates.length < 2) return <div className="empty">표시할 데이터가 없어요</div>;
  let min = Math.min(...all, ...(baseline !== undefined ? [baseline] : []));
  let max = Math.max(...all, ...(baseline !== undefined ? [baseline] : []));
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.1;
  min -= pad; max += pad;
  const x = (i: number) => padL + (i / (dates.length - 1)) * (W - padL - padR);
  const y = (v: number) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);
  const ticks =
    baseline !== undefined
      ? [min + (max - min) * 0.08, baseline, max - (max - min) * 0.08].filter((t, i, a) => i === 1 || Math.abs(y(t) - y(a[1])) > 18)
      : [0, 0.5, 1].map((t) => min + (max - min) * t);
  const step = Math.max(1, Math.ceil(dates.length / 5));
  const xLabels = dates.map((d, i) => ({ d, i })).filter(({ i }) => i % step === 0 || i === dates.length - 1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="line-chart" role="img">
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={padL} x2={W - padR} y1={y(t)} y2={y(t)}
            stroke={t === baseline ? '#b0b8c1' : '#eef0f3'}
            strokeDasharray={t === baseline ? '4 4' : undefined}
          />
          <text x={padL - 6} y={y(t) + 4} textAnchor="end" className={`axis ${t === baseline ? 'base' : ''}`}>{format(t)}</text>
        </g>
      ))}
      {xLabels.map(({ d, i }) => (
        <text key={d} x={x(i)} y={H - 6} textAnchor="middle" className="axis">{shortDate(d)}</text>
      ))}
      {series.map((s) => {
        const pts = s.values.map((v, i) => (v === null ? null : [x(i), y(v)])).filter(Boolean) as number[][];
        const last = pts[pts.length - 1];
        return (
          <g key={s.name}>
            <path
              d={pts.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}
              fill="none" stroke={s.color} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round"
            />
            {last && <circle cx={last[0]} cy={last[1]} r={3.5} fill="#fff" stroke={s.color} strokeWidth={2} />}
          </g>
        );
      })}
    </svg>
  );
}

export function Legend({ series }: { series: LineSeries[] }) {
  return (
    <div className="legend">
      {series.map((s) => (
        <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>
      ))}
    </div>
  );
}
