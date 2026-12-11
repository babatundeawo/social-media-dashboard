// localStorage can throw or be empty (private windows, blocked site data), so every access is guarded.
// It is used only for per-device conveniences: theme, filters, dismissed prompts, read notifications.

export function readStore(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeStore(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore: the app works without it.
  }
}

export function removeStore(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore.
  }
}
