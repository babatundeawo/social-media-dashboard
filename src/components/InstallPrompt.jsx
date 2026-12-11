import { useState } from 'react';
import Icon from './Icon.jsx';
import Modal from './Modal.jsx';
import { useInstall } from '../lib/pwa.jsx';
import { useToast } from '../lib/toast.jsx';

export default function InstallPrompt() {
  const { show, ios, install, dismiss } = useInstall();
  const [help, setHelp] = useState(false);
  const toast = useToast();

  if (!show && !help) return null;

  const onInstall = async () => {
    if (ios) return setHelp(true);
    const ok = await install();
    if (ok) toast.push('Pulse is installed. Find it on your home screen.');
    else dismiss();
  };

  return (
    <>
      {show && (
        <aside className="install no-print" aria-label="Install Pulse">
          <p>
            <strong>Install Pulse</strong>
            Open it like an app, with its own icon, full screen and offline access to your saved data.
          </p>
          <button type="button" className="btn btn--primary btn--sm" onClick={onInstall}>
            {ios ? 'How to install' : 'Install'}
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={dismiss}>
            Not now
          </button>
        </aside>
      )}
      <Modal open={help} onClose={() => setHelp(false)} title="Add Pulse to your iPhone or iPad">
        <ol className="steps">
          <li>
            <span>
              Open this page in <strong>Safari</strong>. Other iOS browsers cannot add apps.
            </span>
          </li>
          <li>
            <span>
              Tap the <strong>Share</strong> button <Icon name="share" size={18} /> at the bottom of the screen.
            </span>
          </li>
          <li>
            <span>
              Scroll down and tap <strong>Add to Home Screen</strong>.
            </span>
          </li>
          <li>
            <span>
              Tap <strong>Add</strong>. Pulse now opens from your home screen like an app.
            </span>
          </li>
        </ol>
      </Modal>
    </>
  );
}

export function InstallButton() {
  const { canInstall, ios, install, installed } = useInstall(0);
  const [help, setHelp] = useState(false);
  if (installed) return <p className="hint">Pulse is installed on this device.</p>;
  if (!canInstall) return <p className="hint">Your browser will offer to install Pulse from its menu when it is ready.</p>;
  return (
    <>
      <button type="button" className="btn" onClick={() => (ios ? setHelp(true) : install())}>
        <Icon name="download" size={18} /> {ios ? 'How to install on iOS' : 'Install Pulse'}
      </button>
      <Modal open={help} onClose={() => setHelp(false)} title="Add Pulse to your iPhone or iPad">
        <ol className="steps">
          <li><span>Open this page in <strong>Safari</strong>.</span></li>
          <li><span>Tap <strong>Share</strong> <Icon name="share" size={18} />.</span></li>
          <li><span>Tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</span></li>
        </ol>
      </Modal>
    </>
  );
}
