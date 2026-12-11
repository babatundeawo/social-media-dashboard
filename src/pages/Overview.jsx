import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import ChartCard from '../components/ChartCard.jsx';
import Filters from '../components/Filters.jsx';
import InstallPrompt from '../components/InstallPrompt.jsx';
import { PulseLine } from '../components/Logo.jsx';
import { EmptyState, PageHead, SampleBanner, StatCard, VerifyBanner, platformColor } from '../components/ui.jsx';
import {
  buildInsights,
  downsample,
  filterPosts,
  fmtCompact,
  fmtDate,
  fmtNumber,
  fmtPercent,
  pulseScore,
  summarize,
  topHashtags,
} from '../lib/analytics.js';
import { useFilters } from '../lib/filters.jsx';
import { useData } from '../lib/store.jsx';
import { PageSkeleton } from '../components/Skeleton.jsx';

function PulseCard({ summary }) {
  const { score, parts } = pulseScore(summary);
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <section className="card pulse" aria-label="Pulse score">
      <div className="pulse__top">
        <div className="ring" role="img" aria-label={`Pulse score ${score} out of 100`}>
          <svg viewBox="0 0 132 132">
            <circle className="ring__track" cx="66" cy="66" r={r} fill="none" strokeWidth="12" />
            <circle className="ring__bar" cx="66" cy="66" r={r} fill="none" strokeWidth="12" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
          </svg>
          <div className="ring__value">
            <span>{score}</span>
            <small>of 100</small>
          </div>
        </div>
        <div style={{ flex: '1 1 200px' }}>
          <h2 className="card__title">Pulse score</h2>
          <p className="card__sub">One number for how healthy your channels look right now.</p>
          <ul className="pulse__parts" style={{ marginTop: 12 }}>
            {parts.map((p) => (
              <li key={p.id}>
                <span className="row">
                  <span>{p.label}</span>
                  <span className="num">{p.display}</span>
                </span>
                <span className="progress" role="presentation">
                  <span style={{ width: `${(p.points / p.max) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <PulseLine />
      <details className="formula">
        <summary>How is the score worked out?</summary>
        <p>
          Up to 40 points for engagement rate (full marks at 8% or more), 35 for follower growth over the selected period (full marks at 5% or more) and 25 for posting consistency (full marks at 5 posts a week or more). It is a simple guide, not an industry standard.
        </p>
      </details>
    </section>
  );
}

export default function Overview() {
  const { dataset, loading } = useData();
  const { filters } = useFilters();

  const summary = useMemo(() => summarize(dataset, filters), [dataset, filters]);
  const posts = useMemo(() => filterPosts(dataset.posts, { ...filters, query: '' }, summary.range), [dataset, filters, summary.range]);
  const insights = useMemo(() => buildInsights(summary, posts), [summary, posts]);
  const tags = useMemo(() => topHashtags(posts, 6), [posts]);
  const series = useMemo(() => downsample(summary.series), [summary.series]);

  if (loading) return <PageSkeleton />;

  const t = summary.totals;
  const d = summary.deltas;
  const nothing = !dataset.accounts.length && !dataset.daily.length && !dataset.posts.length;

  return (
    <div className="content">
      <PageHead title="Overview">
        {fmtDate(summary.range.from)} to {fmtDate(summary.range.to)} ({summary.days} days)
      </PageHead>
      <VerifyBanner />
      <SampleBanner />
      <InstallPrompt />

      {nothing ? (
        <EmptyState
          title="No data yet"
          action={
            <Link className="btn btn--primary" to="/accounts">
              Add accounts and import stats
            </Link>
          }
        >
          Add an account or import a CSV of your stats to see your dashboard come to life.
        </EmptyState>
      ) : (
        <>
          <Filters />

          <div className="hero-grid">
            <PulseCard summary={summary} />
            <section className="card" aria-label="Insights">
              <div className="card__head">
                <div>
                  <h2 className="card__title">Insights</h2>
                  <p className="card__sub">Plain rules applied to your numbers, not machine learning.</p>
                </div>
              </div>
              {insights.length ? (
                <ul className="list">
                  {insights.map((i) => (
                    <li className="insight" key={i.id}>
                      <strong>{i.title}</strong>
                      <span>{i.body}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="hint">Insights appear once there are a few posts and two periods of data to compare.</p>
              )}
            </section>
          </div>

          <div className="stats">
            <StatCard icon="users" label="Followers" value={fmtNumber(t.followers)} delta={d.followers} suffix="%" deltaLabel={t.followerChange != null ? `(${t.followerChange >= 0 ? '+' : ''}${fmtNumber(t.followerChange)})` : ''} />
            <StatCard icon="heart" label="Likes" value={fmtCompact(t.likes)} delta={d.likes} suffix="%" />
            <StatCard icon="message" label="Comments" value={fmtCompact(t.comments)} delta={d.comments} suffix="%" />
            <StatCard icon="trend" label="Engagement" value={fmtPercent(t.engagementRate)} delta={d.engagementRate} suffix=" pts" />
            <StatCard icon="file" label="Posts" value={fmtNumber(t.posts)} delta={d.posts} suffix="%" />
          </div>

          <div className="chart-grid chart-grid--2">
            <ChartCard title="Follower growth" sub="Total followers across the selected platforms" data={series} kind="area" series={[{ key: 'followers', label: 'Followers', color: 'var(--chart-1)' }]} />
            <ChartCard title="Likes trend" sub="Likes per day (summed when zoomed out)" data={series} kind="line" series={[{ key: 'likes', label: 'Likes', color: 'var(--chart-4)' }]} />
            <ChartCard title="Comments trend" sub="Comments per day (summed when zoomed out)" data={series} kind="line" series={[{ key: 'comments', label: 'Comments', color: 'var(--chart-2)' }]} />
            <ChartCard
              title="Engagement overview"
              sub="Likes, comments and shares"
              data={series}
              kind="bar"
              stacked
              series={[
                { key: 'likes', label: 'Likes', color: 'var(--chart-1)' },
                { key: 'comments', label: 'Comments', color: 'var(--chart-2)' },
                { key: 'shares', label: 'Shares', color: 'var(--chart-3)' },
              ]}
            />
          </div>

          <div className="chart-grid chart-grid--2">
            <section className="card" aria-label="By platform">
              <div className="card__head">
                <div>
                  <h2 className="card__title">By platform</h2>
                  <p className="card__sub">Where your audience and engagement come from</p>
                </div>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <caption className="sr-only">Followers, reach and engagement rate by platform</caption>
                  <thead>
                    <tr>
                      <th scope="col">Platform</th>
                      <th scope="col">Followers</th>
                      <th scope="col">Reach</th>
                      <th scope="col">Eng. rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.byPlatform.map((p) => (
                      <tr key={p.platform}>
                        <th scope="row" style={{ textAlign: 'left', fontWeight: 600 }}>
                          <i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, marginRight: 8, background: platformColor(p.platform) }} />
                          {p.platform}
                        </th>
                        <td>{fmtNumber(p.followers)}</td>
                        <td>{fmtCompact(p.reach)}</td>
                        <td>{fmtPercent(p.engagementRate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="card" aria-label="Hashtag analytics">
              <div className="card__head">
                <div>
                  <h2 className="card__title">Top hashtags</h2>
                  <p className="card__sub">Ranked by average engagement rate per post</p>
                </div>
              </div>
              {tags.length ? (
                tags.map((h) => (
                  <div className="tag-row" key={h.tag}>
                    <b>#{h.tag}</b>
                    <span className="hint">{h.posts} post{h.posts === 1 ? '' : 's'}</span>
                    <span className="num" style={{ fontWeight: 700 }}>{fmtPercent(h.avgRate)}</span>
                  </div>
                ))
              ) : (
                <p className="hint">No hashtags in this selection. Add hashtags to your post data to see them ranked.</p>
              )}
              <p style={{ marginTop: 16 }}>
                <Link to="/posts">See all posts</Link>
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
