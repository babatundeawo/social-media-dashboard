import { useId } from 'react';
import { LEVELS, POST_TYPES, PRESETS, dataBounds } from '../lib/analytics.js';
import { useFilters } from '../lib/filters.jsx';
import { useData } from '../lib/store.jsx';

export default function Filters({ posts = false }) {
  const { filters, setFilter, reset } = useFilters();
  const { dataset } = useData();
  const uid = useId();
  const platforms = [...new Set([...dataset.accounts.map((a) => a.platform), ...dataset.daily.map((r) => r.platform), ...dataset.posts.map((p) => p.platform)])].sort();
  const bounds = dataBounds(dataset);

  return (
    <form className="card filters no-print" role="search" aria-label="Filter analytics" onSubmit={(e) => e.preventDefault()}>
      <div className="field">
        <label htmlFor={`${uid}-platform`}>Platform</label>
        <select id={`${uid}-platform`} className="select" value={filters.platform} onChange={(e) => setFilter({ platform: e.target.value })}>
          <option value="all">All platforms</option>
          {platforms.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor={`${uid}-range`}>Date range</label>
        <select id={`${uid}-range`} className="select" value={filters.preset} onChange={(e) => setFilter({ preset: e.target.value, ...(e.target.value === 'custom' && !filters.from ? { from: bounds.min, to: bounds.max } : {}) })}>
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.id === 'custom' ? 'Custom range' : `Last ${p.label}`}
            </option>
          ))}
        </select>
      </div>

      {filters.preset === 'custom' && (
        <>
          <div className="field">
            <label htmlFor={`${uid}-from`}>From</label>
            <input id={`${uid}-from`} type="date" className="input" value={filters.from} min={bounds.min} max={filters.to || bounds.max} onChange={(e) => setFilter({ from: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor={`${uid}-to`}>To</label>
            <input id={`${uid}-to`} type="date" className="input" value={filters.to} min={filters.from || bounds.min} max={bounds.max} onChange={(e) => setFilter({ to: e.target.value })} />
          </div>
        </>
      )}

      {posts && (
        <>
          <div className="field">
            <label htmlFor={`${uid}-type`}>Post type</label>
            <select id={`${uid}-type`} className="select" value={filters.type} onChange={(e) => setFilter({ type: e.target.value })}>
              <option value="all">All types</option>
              {POST_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${uid}-level`}>Engagement level</label>
            <select id={`${uid}-level`} className="select" value={filters.level} onChange={(e) => setFilter({ level: e.target.value })}>
              <option value="all">Any level</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l[0].toUpperCase() + l.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="field field--wide">
            <label htmlFor={`${uid}-q`}>Search captions and hashtags</label>
            <input id={`${uid}-q`} type="search" className="input" placeholder="Try a word or #hashtag" value={filters.query} onChange={(e) => setFilter({ query: e.target.value })} autoComplete="off" enterKeyHint="search" />
          </div>
        </>
      )}

      <button type="button" className="btn" onClick={reset}>
        Reset filters
      </button>
    </form>
  );
}
