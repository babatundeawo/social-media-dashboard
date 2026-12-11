import { useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';
import Notifications from './Notifications.jsx';
import Popover from './Popover.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useOnline } from '../lib/pwa.jsx';
import { useData } from '../lib/store.jsx';
import { useTheme } from '../lib/theme.jsx';

const NAV = [
  { to: '/', label: 'Overview', icon: 'home', end: true },
  { to: '/posts', label: 'Posts', icon: 'grid' },
  { to: '/reports', label: 'Reports', icon: 'chart' },
  { to: '/goals', label: 'Goals', icon: 'target' },
  { to: '/accounts', label: 'Accounts', icon: 'users' },
];

function initials(user) {
  const src = user.displayName || user.email || 'G';
  return src
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');
}

export default function Shell() {
  const { user, logout } = useAuth();
  const { usingSample } = useData();
  const { resolved, toggle } = useTheme();
  const online = useOnline();
  const main = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Move focus to the page content after navigating so keyboard and screen reader users start at the top.
  useEffect(() => {
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="shell">
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to content
      </a>

      <aside className="sidebar" aria-label="Sidebar">
        <Logo />
        <nav aria-label="Main">
          <ul className="nav-list">
            {NAV.map((n) => (
              <li key={n.to}>
                <NavLink to={n.to} end={n.end} className="nav-link">
                  <Icon name={n.icon} /> {n.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="sidebar__foot">
          {usingSample && <span className="badge badge--demo">Showing sample data</span>}
        </div>
      </aside>

      <div className="main">
        {!online && (
          <div className="offline-bar" role="status">
            You are offline. Saved data is still available; changes sync when you reconnect.
          </div>
        )}
        <header className="topbar">
          <Logo className="topbar__brand topbar__brand--mobile" />
          <span className="badge badge--demo" style={{ display: usingSample ? undefined : 'none' }}>
            Sample data
          </span>
          <div className="topbar__actions">
            <Notifications />
            <button type="button" className="btn btn--ghost btn--icon" onClick={toggle} aria-label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
              <Icon name={resolved === 'dark' ? 'sun' : 'moon'} />
            </button>
            <Popover
              label="Account"
              trigger={
                <button type="button" className="btn btn--ghost btn--icon" aria-label="Account menu">
                  <span className="avatar">{initials(user)}</span>
                </button>
              }
            >
              {(close) => (
                <>
                  <div className="popover__head" style={{ display: 'grid' }}>
                    <span>{user.guest ? 'Guest session' : user.displayName || 'Your account'}</span>
                    {user.email && <span className="hint">{user.email}</span>}
                  </div>
                  <div className="menu">
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        navigate('/settings');
                      }}
                    >
                      <Icon name="settings" size={18} /> Settings
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        close();
                        await logout();
                      }}
                    >
                      <Icon name="logout" size={18} /> {user.guest ? 'Leave demo' : 'Sign out'}
                    </button>
                  </div>
                </>
              )}
            </Popover>
          </div>
        </header>

        <main id="main" tabIndex={-1} ref={main} style={{ outline: 'none' }}>
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Main">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}>
            <Icon name={n.icon} />
            {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
