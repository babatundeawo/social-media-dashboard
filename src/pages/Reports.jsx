import { useMemo, useState } from 'react';
import ChartCard from '../components/ChartCard.jsx';
import Filters from '../components/Filters.jsx';
import Icon from '../components/Icon.jsx';
import { PageSkeleton } from '../components/Skeleton.jsx';
import { EmptyState, PageHead, SampleBanner, StatCard, VerifyBanner } from '../components/ui.jsx';
import { REPORT_PERIODS, buildReport, fmtCompact, fmtDate, fmtNumber, fmtPercent, summarize } from '../lib/analytics.js';
import { toCSV } from '../lib/csv.js';
import { downloadText } from '../lib/download.js';
import { useFilters } from '../lib/filters.jsx';
import { useData } from '../lib/store.jsx';

const COLUMNS = [
  { label: 'Period', get: (r) => r.label },
  { label: 'Total reach', get: (r) => r.reach },
  { label: 'Impressions', get: (r) => r.impressions },
  { label: 'Engagement', get: (r) => r.engagement },
  { label: 'Engagement rate %', get: (r) => r.engagementRate.toFixed(2) },
  { label: 'Followers', get: (r) => r.followers },
  { label: 'Audience growth', get: (r) => r.growth },
];

export default function Reports() {
  const { dataset, loading } = useData();
  const { filters } = useFilters();
  const [period, setPeriod] = useState('weekly');

  const summary = useMemo(() => summarize(dataset, filters), [dataset, filters]);
  const rows = useMemo(() => buildReport(summary.series, period), [summary.series, period]);

  if (loading) return <PageSkeleton />;

  const t = summary.totals;
  const growth = rows.reduce((s, r) => s + r.growth, 0);
  const label = REPORT_PERIODS.find((p) => p.id === period).label;
  const chartData = rows.map((r) => ({ ...r, date: r.key }));

  return (
    <div className="content">
      <PageHead
        title="Reports"
        actions={
          <>
            <button type="button" className="btn" onClick={() => downloadText(`pulse-${period}-report.csv`, toCSV(COLUMNS, rows), 'text/csv')} disabled={!rows.length}>
              <Icon name="download" size={18} /> Export CSV
            </button>
            <button type="button" className="btn" onClick={() => window.print()} disabled={!rows.length}>
              <Icon name="print" size={18} /> Print or save as PDF
            </button>
          </>
        }
      >
        {fmtDate(summary.range.from)} to {fmtDate(summary.range.to)}. Group your numbers by day, week, month or year.
      </PageHead>
      <VerifyBanner />
      <SampleBanner />
      <Filters />

      <div className="segmented no-print" role="group" aria-label="Report period">
        {REPORT_PERIODS.map((p) => (
          <button key={p.id} type="button" aria-pressed={period === p.id} onClick={() => setPeriod(p.id)}>
            {p.label}
          </button>
        ))}
      </div>

      {rows.length ? (
        <>
          <div className="stats" style={{ gridTemplateColumns: undefined }}>
            <StatCard icon="eye" label="Total reach" value={fmtCompact(t.reach)} delta={summary.deltas.reach} suffix="%" />
            <StatCard icon="chart" label="Impressions" value={fmtCompact(t.impressions)} delta={null} />
            <StatCard icon="trend" label="Engagement" value={fmtCompact(t.interactions)} delta={null} />
            <StatCard icon="heart" label="Engagement rate" value={fmtPercent(t.engagementRate)} delta={summary.deltas.engagementRate} suffix=" pts" />
            <StatCard icon="users" label="Audience growth" value={`${growth >= 0 ? '+' : ''}${fmtNumber(growth)}`} delta={summary.deltas.followers} suffix="%" />
          </div>

          <ChartCard
            title={`${label} reach and engagement`}
            sub="Reach against interactions in each period"
            kind="bar"
            data={chartData}
            labelFormat={(v) => (period === 'weekly' ? `Wk ${v.slice(5)}` : v)}
            series={[
              { key: 'reach', label: 'Reach', color: 'var(--chart-1)' },
              { key: 'engagement', label: 'Engagement', color: 'var(--chart-2)' },
            ]}
          />

          <section className="card" aria-label={`${label} report table`}>
            <div className="card__head">
              <div>
                <h2 className="card__title">{label} report</h2>
                <p className="card__sub">{rows.length} period{rows.length === 1 ? '' : 's'}</p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="table">
                <caption className="sr-only">{label} analytics report</caption>
                <thead>
                  <tr>
                    {COLUMNS.map((c) => (
                      <th scope="col" key={c.label}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...rows].reverse().map((r) => (
                    <tr key={r.key}>
                      <th scope="row" style={{ textAlign: 'left', fontWeight: 600 }}>{r.label}</th>
                      <td>{fmtNumber(r.reach)}</td>
                      <td>{fmtNumber(r.impressions)}</td>
                      <td>{fmtNumber(r.engagement)}</td>
                      <td>{fmtPercent(r.engagementRate)}</td>
                      <td>{fmtNumber(r.followers)}</td>
                      <td>{r.growth >= 0 ? '+' : ''}{fmtNumber(r.growth)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <EmptyState title="No daily data to report on">Reports are built from daily stats. Import a daily stats CSV on the Accounts page.</EmptyState>
      )}
    </div>
  );
}
