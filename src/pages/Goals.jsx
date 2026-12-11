import { useId, useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageSkeleton } from '../components/Skeleton.jsx';
import { EmptyState, PageHead, SampleBanner, VerifyBanner } from '../components/ui.jsx';
import { GOAL_METRICS, fmtDate, fmtNumber, goalCurrent, goalPercent } from '../lib/analytics.js';
import { useData } from '../lib/store.jsx';
import { useToast } from '../lib/toast.jsx';

export default function Goals() {
  const { dataset, goals, loading, canWrite, emailVerified, addGoal, removeGoal } = useData();
  const toast = useToast();
  const uid = useId();
  const [form, setForm] = useState({ metric: 'followers', target: '', deadline: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => goals.map((g) => ({ ...g, current: goalCurrent(g, dataset) })), [goals, dataset]);

  if (loading) return <PageSkeleton />;
  const disabled = !canWrite || !emailVerified;
  const metric = GOAL_METRICS.find((m) => m.id === form.metric);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const target = Number(form.target);
    if (!Number.isFinite(target) || target <= 0 || target > 1e10) return setError('Enter a target number greater than zero.');
    setBusy(true);
    try {
      await addGoal({ metric: form.metric, target, deadline: form.deadline });
      setForm({ ...form, target: '', deadline: '' });
      toast.push('Goal added.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="content">
      <PageHead title="Goals">Set a target and watch your progress. Progress updates as new data arrives.</PageHead>
      <VerifyBanner />
      <SampleBanner />

      <section className="card" aria-label="New goal">
        <div className="card__head">
          <h2 className="card__title">New goal</h2>
        </div>
        {disabled && <p className="hint" style={{ marginBottom: 12 }}>{!canWrite ? 'Create a free account to save goals.' : 'Verify your email address to switch saving on.'}</p>}
        <form className="form-grid form-grid--3" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor={`${uid}-m`}>Metric</label>
            <select id={`${uid}-m`} className="select" value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value })} disabled={disabled}>
              {GOAL_METRICS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${uid}-t`}>Target{metric.unit ? ` (${metric.unit})` : ''}</label>
            <input id={`${uid}-t`} className="input" inputMode="decimal" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} placeholder="e.g. 20000" disabled={disabled} aria-invalid={Boolean(error)} />
          </div>
          <div className="field">
            <label htmlFor={`${uid}-d`}>Deadline (optional)</label>
            <input id={`${uid}-d`} type="date" className="input" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} disabled={disabled} />
          </div>
          {error && (
            <p className="error-text" role="alert" style={{ gridColumn: '1 / -1' }}>
              {error}
            </p>
          )}
          <div>
            <button type="submit" className={`btn btn--primary ${busy ? 'is-loading' : ''}`} disabled={disabled || busy}>
              <Icon name="plus" size={18} /> Add goal
            </button>
          </div>
        </form>
      </section>

      {rows.length ? (
        <div className="chart-grid chart-grid--2">
          {rows.map((g) => {
            const m = GOAL_METRICS.find((x) => x.id === g.metric);
            const pct = goalPercent(g.current, g.target);
            const cur = m.unit === '%' ? `${g.current.toFixed(1)}%` : fmtNumber(g.current);
            const tgt = m.unit === '%' ? `${g.target}%` : fmtNumber(g.target);
            return (
              <article className="card goal" key={g.id} aria-label={m.label}>
                <div className="goal__head">
                  <div>
                    <h2 className="card__title">{m.label}</h2>
                    <p className="card__sub">{g.deadline ? `By ${fmtDate(g.deadline)}` : 'No deadline'}</p>
                  </div>
                  <button type="button" className="btn btn--ghost btn--icon btn--danger" aria-label={`Delete goal ${m.label}`} onClick={() => removeGoal(g.id).catch((e) => toast.push(e.message))}>
                    <Icon name="trash" size={18} />
                  </button>
                </div>
                <p>
                  <strong className="num" style={{ fontSize: 'var(--step-2)', fontFamily: 'var(--font-display)' }}>
                    {cur}
                  </strong>{' '}
                  <span className="hint">of {tgt}</span>
                </p>
                <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label={`${m.label} progress`}>
                  <span style={{ width: `${pct}%` }} />
                </div>
                <p className="hint">{pct >= 100 ? 'Goal reached.' : `${pct.toFixed(0)}% there`}</p>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No goals yet">{canWrite ? 'Add your first goal above, for example 20,000 followers.' : 'Goals are saved to your account. Create a free account to set some.'}</EmptyState>
      )}
    </div>
  );
}
