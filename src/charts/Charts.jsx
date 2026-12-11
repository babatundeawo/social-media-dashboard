import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fmtCompact, fmtNumber, fmtShortDate } from '../lib/analytics.js';

function Tip({ active, payload, label, series, labelFormat }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      <strong>{labelFormat ? labelFormat(label) : label}</strong>
      {series.map((s) => {
        const p = payload.find((x) => x.dataKey === s.key);
        return p ? (
          <div key={s.key}>
            <span>
              <i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: s.color, marginRight: 6 }} />
              {s.label}
            </span>
            <b className="num">{fmtNumber(p.value)}</b>
          </div>
        ) : null;
      })}
    </div>
  );
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One chart component for every trend: line, area or (stacked) bars. */
export default function TrendChart({ data, series, kind = 'line', stacked = false, xKey = 'date', height = 260, labelFormat = fmtShortDate }) {
  const animate = !reduced() && data.length <= 90;
  const common = { data, margin: { top: 8, right: 8, bottom: 0, left: 0 } };
  const axes = [
    <CartesianGrid key="g" stroke="var(--chart-grid)" vertical={false} />,
    <XAxis
      key="x"
      dataKey={xKey}
      tickFormatter={labelFormat}
      tickLine={false}
      axisLine={false}
      minTickGap={28}
      tickMargin={8}
    />,
    <YAxis key="y" tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={44} />,
    <Tooltip key="t" cursor={{ stroke: 'var(--control-border)', strokeDasharray: 4 }} content={<Tip series={series} labelFormat={labelFormat} />} />,
  ];

  return (
    <div className="chart-box" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        {kind === 'area' ? (
          <AreaChart {...common}>
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0.02} />
                </linearGradient>
              ))}
            </defs>
            {axes}
            {series.map((s) => (
              <Area key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2.5} fill={`url(#fill-${s.key})`} dot={false} isAnimationActive={animate} />
            ))}
          </AreaChart>
        ) : kind === 'bar' ? (
          <BarChart {...common}>
            {axes}
            {series.map((s) => (
              <Bar key={s.key} dataKey={s.key} fill={s.color} stackId={stacked ? 'a' : undefined} radius={stacked ? 0 : [4, 4, 0, 0]} isAnimationActive={animate} />
            ))}
          </BarChart>
        ) : (
          <LineChart {...common}>
            {axes}
            {series.map((s) => (
              <Line key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} isAnimationActive={animate} />
            ))}
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
