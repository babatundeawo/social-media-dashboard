import { useId, useMemo, useState } from 'react';
import Filters from '../components/Filters.jsx';
import Icon from '../components/Icon.jsx';
import { PageSkeleton } from '../components/Skeleton.jsx';
import { EmptyState, PageHead, Pager, SampleBanner, VerifyBanner, thumbGradient } from '../components/ui.jsx';
import { filterPosts, fmtCompact, fmtDate, fmtPercent, interactions, levelOf, postRate, resolveRange } from '../lib/analytics.js';
import { POST_COLUMNS, toCSV } from '../lib/csv.js';
import { useFilters } from '../lib/filters.jsx';
import { useData } from '../lib/store.jsx';
import { downloadText } from '../lib/download.js';

const PAGE_SIZE = 12;
const SORTS = {
  newest: { label: 'Newest first', fn: (a, b) => b.date.localeCompare(a.date) },
  likes: { label: 'Most likes', fn: (a, b) => b.likes - a.likes },
  comments: { label: 'Most comments', fn: (a, b) => b.comments - a.comments },
  rate: { label: 'Highest engagement rate', fn: (a, b) => postRate(b) - postRate(a) },
};

function PostCard({ post }) {
  const rate = postRate(post);
  const level = levelOf(rate);
  return (
    <article className="card post">
      <div className="post__thumb" style={{ background: thumbGradient(post.id) }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <i style={{ width: 10, height: 10, borderRadius: 3, background: '#fff', opacity: 0.9 }} aria-hidden="true" />
          {post.platform}
        </span>
        <span className="badge">{post.type}</span>
      </div>
      <div className="post__body">
        <p className="post__caption">{post.caption || 'No caption'}</p>
        {post.hashtags?.length > 0 && <p className="post__tags">{post.hashtags.map((t) => `#${t}`).join(' ')}</p>}
        <dl className="post__metrics">
          <div><dt>Likes</dt><dd>{fmtCompact(post.likes)}</dd></div>
          <div><dt>Comments</dt><dd>{fmtCompact(post.comments)}</dd></div>
          <div><dt>Shares</dt><dd>{fmtCompact(post.shares)}</dd></div>
          <div><dt>Reach</dt><dd>{fmtCompact(post.reach)}</dd></div>
        </dl>
        <div className="post__foot">
          <time dateTime={post.date}>{fmtDate(post.date)}</time>
          <span className={`badge badge--${level}`}>
            {fmtPercent(rate)} {level}
          </span>
        </div>
      </div>
    </article>
  );
}

export default function Posts() {
  const { dataset, loading } = useData();
  const { filters } = useFilters();
  const [sort, setSort] = useState('newest');
  const [pageState, setPageState] = useState({ key: '', page: 1 });
  const sortId = useId();

  const range = useMemo(() => resolveRange(filters, dataset), [filters, dataset]);
  const list = useMemo(() => filterPosts(dataset.posts, filters, range).sort(SORTS[sort].fn), [dataset, filters, range, sort]);
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  // The page resets to 1 whenever the filters or sort change.
  const key = JSON.stringify([filters, sort]);
  const current = Math.min(pageState.key === key ? pageState.page : 1, pages);
  const setPage = (p) => setPageState({ key, page: p });
  const shown = list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  if (loading) return <PageSkeleton />;

  const exportCsv = () => {
    const cols = POST_COLUMNS.map((c) => ({
      label: c,
      get: (p) => (c === 'hashtags' ? (p.hashtags || []).map((t) => `#${t}`).join(' ') : p[c]),
    }));
    downloadText('pulse-posts.csv', toCSV(cols, list), 'text/csv');
  };

  return (
    <div className="content">
      <PageHead
        title="Posts"
        actions={
          <button type="button" className="btn" onClick={exportCsv} disabled={!list.length}>
            <Icon name="download" size={18} /> Export CSV
          </button>
        }
      >
        Every post in the selected range, with its reach and engagement.
      </PageHead>
      <VerifyBanner />
      <SampleBanner />
      <Filters posts />

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <p aria-live="polite" className="hint">
          {list.length} post{list.length === 1 ? '' : 's'}
          {list.length > 0 && <> &middot; {fmtCompact(list.reduce((s, p) => s + interactions(p), 0))} interactions</>}
        </p>
        <div className="field" style={{ gridTemplateColumns: 'auto auto', alignItems: 'center' }}>
          <label htmlFor={sortId}>Sort by</label>
          <select id={sortId} className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {shown.length ? (
        <>
          <div className="post-grid">
            {shown.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
          <Pager page={current} pages={pages} onPage={setPage} />
        </>
      ) : (
        <EmptyState title="No posts match">Try a wider date range, another platform, or clear the search box.</EmptyState>
      )}
    </div>
  );
}
