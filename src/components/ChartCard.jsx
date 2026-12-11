import { lazy, Suspense, useId, useState } from 'react';
import { ChartSkeleton } from './Skeleton.jsx';
import { fmtNumber, fmtShortDate } from '../lib/analytics.js';

// Recharts is the heaviest dependency, so it loads only when a chart is first shown.
const TrendChart = lazy(() => import('../charts/Charts.jsx'));

export default function ChartCard({ title, sub, data, series, kind, stacked, height, xKey = 'date', labelFormat = fmtShortDate, emptyText }) {
  const [table, setTable] = useState(false);
  const tableId = useId();
  const hasData = data && data.length > 0;
  const rows = hasData ? data.slice(-31).reverse() : [];

  return (
    <section className="card" aria-label={title}>
      <div className="card__head">
        <div>
          <h2 className="card__title">{title}</h2>
          {sub && <p className="card__sub">{sub}</p>}
        </div>
        {hasData && (
          <button type="button" className="link-btn no-print" aria-expanded={table} aria-controls={tableId} onClick={() => setTable((v) => !v)}>
            {table ? 'Hide data table' : 'View data table'}
          </button>
        )}
      </div>

      {hasData ? (
        <>
          <Suspense fallback={<ChartSkeleton height={height} />}>
            <TrendChart data={data} series={series} kind={kind} stacked={stacked} height={height} xKey={xKey} labelFormat={labelFormat} />
          </Suspense>
          <div className="legend">
            {series.map((s) => (
              <span key={s.key}>
                <i style={{ background: s.color }} />
                {s.label}
              </span>
            ))}
          </div>
          {table && (
            <div className="table-wrap" id={tableId} style={{ marginTop: 16, maxHeight: 320 }}>
              <table className="table">
                <caption className="sr-only">{title}: most recent values</caption>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    {series.map((s) => (
                      <th scope="col" key={s.key}>
                        {s.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r[xKey]}>
                      <th scope="row" style={{ fontWeight: 500, textAlign: 'left' }}>
                        {labelFormat(r[xKey])}
                      </th>
                      {series.map((s) => (
                        <td key={s.key}>{fmtNumber(r[s.key])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <div className="empty">
          <p>{emptyText || 'No daily data for this selection yet. Import daily stats on the Accounts page to see this chart.'}</p>
        </div>
      )}
    </section>
  );
}
