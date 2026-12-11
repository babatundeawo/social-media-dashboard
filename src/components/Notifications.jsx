import { useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import Popover from './Popover.jsx';
import { buildNotifications, fmtDate } from '../lib/analytics.js';
import { useAuth } from '../lib/auth.jsx';
import { useData } from '../lib/store.jsx';
import { readStore, writeStore } from '../lib/storage.js';

export default function Notifications() {
  const { user } = useAuth();
  const { dataset } = useData();
  const key = `pulse.read.${user?.uid || 'x'}`;
  const [read, setRead] = useState(() => readStore(key, []));
  const items = useMemo(() => buildNotifications(dataset), [dataset]);
  const unread = items.filter((n) => !read.includes(n.id)).length;

  const markAll = () => {
    const ids = items.map((n) => n.id);
    writeStore(key, ids);
    setRead(ids);
  };

  return (
    <Popover
      label="Notifications"
      trigger={
        <button type="button" className="btn btn--ghost btn--icon" style={{ position: 'relative' }} aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
          <Icon name="bell" />
          {unread > 0 && <span className="bell-dot" aria-hidden="true">{unread}</span>}
        </button>
      }
    >
      <div className="popover__head">
        <span>Notifications</span>
        <button type="button" className="link-btn" onClick={markAll} disabled={!unread}>
          Mark all read
        </button>
      </div>
      {items.length === 0 ? (
        <p className="hint" style={{ padding: 12 }}>
          Nothing yet. Notifications appear when your followers grow, new comments arrive or a report is ready.
        </p>
      ) : (
        items.map((n) => (
          <div key={n.id} className={`notice ${read.includes(n.id) ? 'is-read' : ''}`}>
            <span className="notice__dot" aria-hidden="true" />
            <div>
              <strong>{n.title}</strong>
              <p>{n.body}</p>
              <p className="hint">{fmtDate(n.date)}</p>
            </div>
          </div>
        ))
      )}
      <p className="hint" style={{ padding: '8px 12px 4px' }}>
        Notifications are worked out from your data when you open the app. They are not push messages.
      </p>
    </Popover>
  );
}
