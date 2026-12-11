import { useId, useState } from 'react';
import { InstallButton } from '../components/InstallPrompt.jsx';
import { PageHead, VerifyBanner } from '../components/ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useData } from '../lib/store.jsx';
import { useTheme } from '../lib/theme.jsx';
import { useToast } from '../lib/toast.jsx';

export default function Settings() {
  const { user, updateName, logout } = useAuth();
  const { showSample, setShowSample, canWrite } = useData();
  const { mode, setMode } = useTheme();
  const toast = useToast();
  const uid = useId();
  const [name, setName] = useState(user.displayName || '');
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateName(name);
      toast.push('Profile updated.');
    } catch (err) {
      toast.push(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="content">
      <PageHead title="Settings">Your profile, appearance and app options.</PageHead>
      <VerifyBanner />

      <section className="card" aria-label="Profile">
        <div className="card__head">
          <h2 className="card__title">Profile</h2>
        </div>
        {user.guest ? (
          <p className="hint">You are exploring as a guest, so there is no profile to edit. Leave the demo and create a free account to save your own data.</p>
        ) : (
          <form className="form-grid" onSubmit={save} style={{ maxWidth: 460 }}>
            <div className="field">
              <label htmlFor={`${uid}-n`}>Display name</label>
              <input id={`${uid}-n`} className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" />
            </div>
            <div className="field">
              <label htmlFor={`${uid}-e`}>Email</label>
              <input id={`${uid}-e`} className="input" value={user.email} readOnly aria-describedby={`${uid}-eh`} />
              <span className="hint" id={`${uid}-eh`}>
                {user.emailVerified ? 'Verified.' : 'Not verified yet.'}
              </span>
            </div>
            <div>
              <button type="submit" className={`btn btn--primary ${busy ? 'is-loading' : ''}`} disabled={busy}>
                Save profile
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="card" aria-label="Appearance">
        <div className="card__head">
          <h2 className="card__title">Appearance</h2>
        </div>
        <div className="segmented" role="group" aria-label="Theme">
          {['system', 'light', 'dark'].map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m[0].toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </section>

      <section className="card" aria-label="Data">
        <div className="card__head">
          <h2 className="card__title">Data</h2>
        </div>
        <label className="switch">
          <input type="checkbox" checked={showSample} onChange={(e) => setShowSample(e.target.checked)} disabled={!canWrite} />
          <span className="switch__track" aria-hidden="true" />
          <span>Show sample data until I add my own</span>
        </label>
      </section>

      <section className="card" aria-label="Install">
        <div className="card__head">
          <h2 className="card__title">Install the app</h2>
        </div>
        <InstallButton />
      </section>

      <section className="card" aria-label="Session">
        <div className="card__head">
          <h2 className="card__title">Session</h2>
        </div>
        <button type="button" className="btn" onClick={logout}>
          {user.guest ? 'Leave demo' : 'Sign out'}
        </button>
      </section>
    </div>
  );
}
