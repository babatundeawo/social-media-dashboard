import { useId, useState } from 'react';
import Logo, { PulseLine } from '../components/Logo.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useOnline } from '../lib/pwa.jsx';

const MODES = {
  signin: { title: 'Welcome back', cta: 'Sign in' },
  signup: { title: 'Create your account', cta: 'Create account' },
  reset: { title: 'Reset your password', cta: 'Send reset link' },
};

export default function Login() {
  const { signIn, signUp, signInGoogle, resetPassword, enterGuest, configured, ready, firebaseLoaded } = useAuth();
  const online = useOnline();
  const uid = useId();
  const [mode, setMode] = useState('signin');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const switchMode = (m) => {
    setMode(m);
    setError('');
    setNote('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setNote('');
    if (!form.email.trim()) return setError('Enter your email address.');
    if (mode !== 'reset' && form.password.length < 8) return setError('Use a password with at least 8 characters.');
    setBusy(true);
    try {
      if (mode === 'signin') await signIn(form.email, form.password);
      else if (mode === 'signup') await signUp(form);
      else {
        await resetPassword(form.email);
        setNote('If an account uses that email, a reset link is on its way. Check your spam folder too.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError('');
    setBusy(true);
    try {
      await signInGoogle();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const m = MODES[mode];
  const blocked = !configured || !ready || !firebaseLoaded;

  return (
    <div className="auth">
      <section className="auth__hero" aria-label="About Pulse">
        <Logo />
        <h1>Know how your audience is really doing.</h1>
        <p>Followers, likes, comments and engagement across your accounts, in one calm dashboard that installs like an app.</p>
        <PulseLine />
        <ul className="auth__list">
          <li>Charts, reports and goals, with CSV export</li>
          <li>Works offline once installed</li>
          <li>Free to use. Your data stays in your own account</li>
        </ul>
      </section>

      <main className="auth__panel" aria-label="Sign in">
        <div className="auth__card">
          <h2>{m.title}</h2>

          {!configured && (
            <div className="banner banner--warn" role="alert">
              <p>
                Sign-in is not set up on this copy of the site yet. The site owner needs to add the Firebase settings (see docs/FIREBASE_SETUP.md). You can still explore the demo.
              </p>
            </div>
          )}
          {configured && !online && (
            <div className="banner banner--warn" role="status">
              <p>You are offline. Sign-in needs a connection, but the demo works without one.</p>
            </div>
          )}

          <form className="form-grid" onSubmit={submit} noValidate>
            {mode === 'signup' && (
              <div className="field">
                <label htmlFor={`${uid}-name`}>Your name</label>
                <input id={`${uid}-name`} className="input" value={form.name} onChange={set('name')} autoComplete="name" maxLength={60} />
              </div>
            )}
            <div className="field">
              <label htmlFor={`${uid}-email`}>Email</label>
              <input id={`${uid}-email`} className="input" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck="false" value={form.email} onChange={set('email')} aria-invalid={Boolean(error)} />
            </div>
            {mode !== 'reset' && (
              <div className="field">
                <label htmlFor={`${uid}-pw`}>Password</label>
                <input id={`${uid}-pw`} className="input" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} minLength={8} aria-describedby={mode === 'signup' ? `${uid}-hint` : undefined} />
                {mode === 'signup' && (
                  <span className="hint" id={`${uid}-hint`}>
                    At least 8 characters.
                  </span>
                )}
              </div>
            )}

            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
            {note && (
              <p className="banner" role="status">
                {note}
              </p>
            )}

            <button type="submit" className={`btn btn--primary btn--block ${busy ? 'is-loading' : ''}`} disabled={busy || blocked}>
              {m.cta}
            </button>
          </form>

          {mode === 'signin' && (
            <button type="button" className="link-btn" style={{ justifySelf: 'start' }} onClick={() => switchMode('reset')}>
              Forgot your password?
            </button>
          )}

          {mode !== 'reset' && (
            <>
              <div className="divider">or</div>
              <button type="button" className="btn btn--block" onClick={google} disabled={busy || blocked}>
                Continue with Google
              </button>
            </>
          )}

          <p className="hint">
            {mode === 'signin' && (
              <>
                New here?{' '}
                <button type="button" className="link-btn" onClick={() => switchMode('signup')}>
                  Create an account
                </button>
              </>
            )}
            {mode !== 'signin' && (
              <>
                Already have an account?{' '}
                <button type="button" className="link-btn" onClick={() => switchMode('signin')}>
                  Sign in
                </button>
              </>
            )}
          </p>

          <div className="divider">no account needed</div>
          <button type="button" className="btn btn--block" onClick={enterGuest}>
            Explore the demo
          </button>
          <p className="hint">The demo uses sample data and saves nothing.</p>
        </div>
      </main>
    </div>
  );
}
