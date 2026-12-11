import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useData } from '../lib/store.jsx';
import { useToast } from '../lib/toast.jsx';

export function PageHead({ title, children, actions }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {actions && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{actions}</div>}
    </div>
  );
}

export function StatCard({ icon, label, value, delta, deltaLabel = 'vs previous period', suffix = '' }) {
  const dir = delta == null ? 'flat' : delta > 0.05 ? 'up' : delta < -0.05 ? 'down' : 'flat';
  const arrow = dir === 'up' ? '▲' : dir === 'down' ? '▼' : '–';
  return (
    <div className="card stat">
      <span className="stat__label">
        <Icon name={icon} size={18} /> {label}
      </span>
      <span className="stat__value">{value}</span>
      <span className={`delta delta--${dir}`}>
        {delta == null ? (
          'No earlier data'
        ) : (
          <>
            <span aria-hidden="true">{arrow}</span> {Math.abs(delta).toFixed(1)}
            {suffix} <span className="sr-only">{dir === 'up' ? 'increase' : dir === 'down' ? 'decrease' : 'no change'}</span>
            <span style={{ fontWeight: 500 }}> {deltaLabel}</span>
          </>
        )}
      </span>
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="card empty">
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}

export function SampleBanner() {
  const { usingSample, canWrite } = useData();
  const { user, logout } = useAuth();
  if (!usingSample) return null;
  return (
    <div className="banner no-print" role="note">
      <p>
        <strong>You are looking at sample data.</strong>{' '}
        {canWrite
          ? 'It disappears as soon as you add your own stats.'
          : 'Every number here is made up to show what Pulse can do. Create a free account to track your own.'}
      </p>
      {canWrite ? (
        <Link className="btn btn--sm btn--primary" to="/accounts">
          Import my data
        </Link>
      ) : (
        <button type="button" className="btn btn--sm btn--primary" onClick={logout}>
          {user?.guest ? 'Create an account' : 'Sign in'}
        </button>
      )}
    </div>
  );
}

export function VerifyBanner() {
  const { user, resendVerification, refreshUser } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (!user || user.guest || user.emailVerified) return null;

  const act = async (fn, ok) => {
    setBusy(true);
    try {
      await fn();
      toast.push(ok);
    } catch (e) {
      toast.push(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="banner banner--warn no-print" role="note">
      <p>
        <strong>Verify your email to save data.</strong> We sent a link to {user.email}. You can look around now, but saving needs a verified address.
      </p>
      <button type="button" className="btn btn--sm" disabled={busy} onClick={() => act(resendVerification, 'Verification email sent.')}>
        Resend email
      </button>
      <button type="button" className="btn btn--sm btn--primary" disabled={busy} onClick={() => act(refreshUser, 'Checked. If you verified, saving is now switched on.')}>
        I have verified
      </button>
    </div>
  );
}

export function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <nav className="pager no-print" aria-label="Pagination">
      <button type="button" className="btn btn--sm" onClick={() => onPage(page - 1)} disabled={page <= 1}>
        Previous
      </button>
      <span aria-live="polite">
        Page {page} of {pages}
      </span>
      <button type="button" className="btn btn--sm" onClick={() => onPage(page + 1)} disabled={page >= pages}>
        Next
      </button>
    </nav>
  );
}

export function platformColor(platform) {
  const order = ['Instagram', 'X', 'TikTok', 'LinkedIn', 'YouTube', 'Facebook', 'Other'];
  const i = Math.max(0, order.indexOf(platform));
  return `var(--chart-${(i % 6) + 1})`;
}

const GRADIENTS = [
  ['#4338ca', '#7c3aed'],
  ['#0f766e', '#0369a1'],
  ['#9a3412', '#be185d'],
  ['#1d4ed8', '#0f766e'],
  ['#6d28d9', '#be185d'],
  ['#115e59', '#4338ca'],
];

/** Thumbnails are generated gradients, so no copyrighted images are ever loaded. */
export function thumbGradient(seed) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const [a, b] = GRADIENTS[h % GRADIENTS.length];
  return `linear-gradient(135deg, ${a}, ${b})`;
}
