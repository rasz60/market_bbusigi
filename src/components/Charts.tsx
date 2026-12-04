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
  /** 선 끝 동그라미 안에 넣을 아이콘(이모지). 있으면 끝 표시가 커져요. */
  icon?: string;
}

const ICON_R = 11;

/** 끝 아이콘이 서로 겹치지 않게 세로 위치를 비켜요. */
function spreadLabels(ys: number[], gap: number, top: number, bottom: number) {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < order.length; k++) order[k].y = Math.max(order[k].y, order[k - 1].y + gap);
  const overflow = order.length ? order[order.length - 1].y - bottom : 0;
  if (overflow > 0) for (const o of order) o.y -= overflow;
  for (let k = order.length - 2; k >= 0; k--) order[k].y = Math.min(order[k].y, order[k + 1].y - gap);
  if (order.length && order[0].y < top) { const d = top - order[0].y; for (const o of order) o.y += d; }
  const out = [...ys];
  for (const o of order) out[o.i] = o.y;
  return out;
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
  const withIcons = series.some((s) => s.icon);
  const padL = 40, padR = withIcons ? ICON_R + 6 : 10, padT = withIcons ? ICON_R + 2 : 10, padB = 24;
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
      {(() => {
        const lines = series.map((s) => {
          const pts = s.values.map((v, i) => (v === null ? null : [x(i), y(v)])).filter(Boolean) as number[][];
          return { s, pts, last: pts[pts.length - 1] };
        });
        const iconYs = spreadLabels(lines.map((l) => l.last?.[1] ?? 0), ICON_R * 2 + 2, ICON_R + 1, H - padB - ICON_R);
        return (
          <>
            {lines.map(({ s, pts }) => (
              <path
                key={s.name}
                d={pts.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}
                fill="none" stroke={s.color} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round"
              />
            ))}
            {lines.map(({ s, last }, i) => {
              if (!last) return null;
              if (!s.icon) return <circle key={s.name} cx={last[0]} cy={last[1]} r={3.5} fill="#fff" stroke={s.color} strokeWidth={2} />;
              const cy = iconYs[i];
              return (
                <g key={s.name} className="end-icon">
                  {Math.abs(cy - last[1]) > 2 && <line x1={last[0]} y1={last[1]} x2={last[0]} y2={cy} stroke={s.color} strokeWidth={1.5} />}
                  <circle cx={last[0]} cy={last[1]} r={2.5} fill={s.color} />
                  <circle cx={last[0]} cy={cy} r={ICON_R} fill="#fff" stroke={s.color} strokeWidth={2.2} />
                  <text x={last[0]} y={cy + 4.2} textAnchor="middle" fontSize="12">{s.icon}</text>
                </g>
              );
            })}
          </>
        );
      })()}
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
