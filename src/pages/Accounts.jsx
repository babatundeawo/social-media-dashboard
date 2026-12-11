import { useId, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import { PageSkeleton } from '../components/Skeleton.jsx';
import { EmptyState, PageHead, SampleBanner, VerifyBanner, platformColor } from '../components/ui.jsx';
import { PLATFORMS, fmtNumber, summarize, DEFAULT_FILTERS } from '../lib/analytics.js';
import { DAILY_TEMPLATE, MAX_ROWS, POST_TEMPLATE, readImport } from '../lib/csv.js';
import { downloadText } from '../lib/download.js';
import { useData } from '../lib/store.jsx';
import { useToast } from '../lib/toast.jsx';

const MAX_FILE = 1_500_000;

function AddAccount({ disabled }) {
  const { addAccount } = useData();
  const toast = useToast();
  const uid = useId();
  const [form, setForm] = useState({ platform: 'Instagram', username: '', followers: '', following: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const num = (v) => (v === '' ? 0 : Number(v));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.username.trim()) return setError('Enter the account handle, for example mybrand.');
    const followers = num(form.followers);
    const following = num(form.following);
    if (![followers, following].every((n) => Number.isInteger(n) && n >= 0 && n <= 1e10)) return setError('Followers and following must be whole numbers, 0 or higher.');
    setBusy(true);
    try {
      await addAccount({ platform: form.platform, username: form.username, followers, following });
      setForm({ platform: form.platform, username: '', followers: '', following: '' });
      toast.push('Account added.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form-grid" onSubmit={submit} noValidate>
      <div className="form-grid form-grid--2">
        <div className="field">
          <label htmlFor={`${uid}-p`}>Platform</label>
          <select id={`${uid}-p`} className="select" value={form.platform} onChange={set('platform')} disabled={disabled}>
            {PLATFORMS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${uid}-u`}>Handle</label>
          <input id={`${uid}-u`} className="input" value={form.username} onChange={set('username')} placeholder="mybrand" autoComplete="off" autoCapitalize="none" spellCheck="false" maxLength={60} disabled={disabled} aria-invalid={Boolean(error)} aria-describedby={error ? `${uid}-e` : undefined} />
        </div>
        <div className="field">
          <label htmlFor={`${uid}-f`}>Followers</label>
          <input id={`${uid}-f`} className="input" inputMode="numeric" pattern="[0-9]*" value={form.followers} onChange={set('followers')} placeholder="0" disabled={disabled} />
        </div>
        <div className="field">
          <label htmlFor={`${uid}-g`}>Following</label>
          <input id={`${uid}-g`} className="input" inputMode="numeric" pattern="[0-9]*" value={form.following} onChange={set('following')} placeholder="0" disabled={disabled} />
        </div>
      </div>
      {error && (
        <p className="error-text" id={`${uid}-e`} role="alert">
          {error}
        </p>
      )}
      <div>
        <button type="submit" className={`btn btn--primary ${busy ? 'is-loading' : ''}`} disabled={disabled || busy}>
          <Icon name="plus" size={18} /> Add account
        </button>
      </div>
    </form>
  );
}

function ImportPanel({ disabled }) {
  const { importItems } = useData();
  const toast = useToast();
  const input = useRef(null);
  const [result, setResult] = useState(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    setResult(null);
    setError('');
    if (!file) return;
    if (file.size > MAX_FILE) return setError('That file is larger than 1.5 MB. Split it into smaller files.');
    if (!/\.csv$/i.test(file.name) && file.type && !file.type.includes('csv') && !file.type.includes('text')) return setError('Choose a .csv file.');
    setName(file.name);
    setResult(readImport(await file.text()));
  };

  const doImport = async () => {
    setBusy(true);
    setError('');
    try {
      await importItems(result.kind, result.items, (done, total) => setProgress(`${done} of ${total}`));
      toast.push(`Imported ${result.items.length} ${result.kind === 'posts' ? 'posts' : 'daily rows'}.`);
      setResult(null);
      setName('');
      if (input.current) input.current.value = '';
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  return (
    <div className="form-grid">
      <p className="hint">
        Export your stats from each platform&apos;s own analytics page, or fill in a template. Two kinds of file work: <strong>posts</strong> (one row per post) and <strong>daily stats</strong> (one row per platform per day). Up to {MAX_ROWS.toLocaleString('en')} rows per file.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn--sm" onClick={() => downloadText('pulse-posts-template.csv', POST_TEMPLATE, 'text/csv')}>
          <Icon name="download" size={16} /> Posts template
        </button>
        <button type="button" className="btn btn--sm" onClick={() => downloadText('pulse-daily-template.csv', DAILY_TEMPLATE, 'text/csv')}>
          <Icon name="download" size={16} /> Daily stats template
        </button>
      </div>

      <div className="field">
        <label htmlFor="csv-file">Choose a CSV file</label>
        <input ref={input} id="csv-file" type="file" accept=".csv,text/csv" className="input" style={{ paddingTop: 9 }} onChange={onFile} disabled={disabled || busy} />
      </div>

      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}

      {result && (
        <div className={`banner ${result.errors.length ? 'banner--warn' : ''}`} role="status">
          <div style={{ flex: '1 1 240px' }}>
            <strong>{name}</strong>
            <p>
              {result.kind ? `Looks like a ${result.kind === 'posts' ? 'posts' : 'daily stats'} file. ` : ''}
              {result.items.length} valid row{result.items.length === 1 ? '' : 's'}
              {result.errors.length ? `, ${result.errors.length} problem${result.errors.length === 1 ? '' : 's'}.` : '.'}
            </p>
            {result.errors.length > 0 && (
              <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 'var(--step--1)' }}>
                {result.errors.slice(0, 5).map((m) => (
                  <li key={m}>{m}</li>
                ))}
                {result.errors.length > 5 && <li>and {result.errors.length - 5} more.</li>}
              </ul>
            )}
          </div>
          <button type="button" className={`btn btn--primary ${busy ? 'is-loading' : ''}`} disabled={disabled || busy || !result.items.length} onClick={doImport}>
            Import {result.items.length} row{result.items.length === 1 ? '' : 's'}
          </button>
          {progress && <span className="hint">Saved {progress}</span>}
        </div>
      )}
    </div>
  );
}

export default function Accounts() {
  const { dataset, loading, canWrite, emailVerified, removeAccount, deleteAllData, hasOwnData, usingSample } = useData();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading) return <PageSkeleton />;

  const disabled = !canWrite || !emailVerified;
  const summary = summarize(dataset, DEFAULT_FILTERS);

  const wipe = async () => {
    setBusy(true);
    try {
      await deleteAllData();
      toast.push('All your saved data was deleted.');
      setConfirm(false);
    } catch (e) {
      toast.push(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="content">
      <PageHead title="Accounts and data">Add the accounts you manage and bring in your numbers.</PageHead>
      <VerifyBanner />
      <SampleBanner />

      <div className="banner" role="note">
        <p>
          <strong>Why CSV and not a &ldquo;Connect&rdquo; button?</strong> Direct connections to Instagram, X, TikTok and similar platforms need a server to hold secret keys and an approved developer app. This site runs on free static hosting with no server, so Pulse works from the stats you export or type in.
        </p>
      </div>

      <section className="card" aria-label="Your accounts">
        <div className="card__head">
          <div>
            <h2 className="card__title">Your accounts</h2>
            <p className="card__sub">{usingSample ? 'These are sample accounts.' : `${dataset.accounts.length} account${dataset.accounts.length === 1 ? '' : 's'}`}</p>
          </div>
        </div>
        {dataset.accounts.length ? (
          <div className="table-wrap">
            <table className="table">
              <caption className="sr-only">Connected accounts</caption>
              <thead>
                <tr>
                  <th scope="col">Account</th>
                  <th scope="col">Followers</th>
                  <th scope="col">Following</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {dataset.accounts.map((a) => {
                  const live = summary.byPlatform.find((p) => p.platform === a.platform);
                  return (
                    <tr key={a.id}>
                      <th scope="row" style={{ textAlign: 'left', fontWeight: 600 }}>
                        <i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, marginRight: 8, background: platformColor(a.platform) }} />
                        {a.platform} <span className="hint">@{a.username}</span>
                      </th>
                      <td>{fmtNumber(live?.followers ?? a.followers)}</td>
                      <td>{fmtNumber(a.following)}</td>
                      <td>
                        {!usingSample && canWrite && (
                          <button
                            type="button"
                            className="btn btn--ghost btn--icon btn--danger"
                            aria-label={`Remove ${a.platform} account @${a.username}`}
                            onClick={async () => {
                              try {
                                await removeAccount(a.id);
                                toast.push('Account removed.');
                              } catch (e) {
                                toast.push(e.message);
                              }
                            }}
                          >
                            <Icon name="trash" size={18} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No accounts yet">Add your first account below.</EmptyState>
        )}
      </section>

      <div className="chart-grid chart-grid--2">
        <section className="card" aria-label="Add an account">
          <div className="card__head">
            <h2 className="card__title">Add an account</h2>
          </div>
          {disabled && <p className="hint" style={{ marginBottom: 12 }}>{!canWrite ? 'Create a free account to save your own data.' : 'Verify your email address to switch saving on.'}</p>}
          <AddAccount disabled={disabled} />
        </section>

        <section className="card" aria-label="Import stats">
          <div className="card__head">
            <h2 className="card__title">Import stats from CSV</h2>
          </div>
          <ImportPanel disabled={disabled} />
        </section>
      </div>

      {canWrite && hasOwnData && (
        <section className="card" aria-label="Delete data">
          <div className="card__head">
            <div>
              <h2 className="card__title">Delete my data</h2>
              <p className="card__sub">Removes every account, post, daily row and goal you saved. This cannot be undone.</p>
            </div>
            <button type="button" className="btn btn--danger" onClick={() => setConfirm(true)}>
              <Icon name="trash" size={18} /> Delete everything
            </button>
          </div>
        </section>
      )}

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Delete all your data?"
        actions={
          <button type="button" className={`btn btn--primary ${busy ? 'is-loading' : ''}`} style={{ background: 'var(--danger)', borderColor: 'var(--danger)', color: '#fff' }} onClick={wipe} disabled={busy}>
            Yes, delete everything
          </button>
        }
      >
        <p>Every account, post, daily row and goal you saved will be removed from your account. Your login stays.</p>
      </Modal>
    </div>
  );
}
