/**
 * storage.js
 * Thin wrapper around localStorage. Every key is namespaced so the app
 * never collides with anything else living on the same GitHub Pages origin.
 */

const STORE_PREFIX = 'malaga_';

const Storage = {
  /** Read a JSON value. Returns fallback if missing or unparsable. */
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(STORE_PREFIX + key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.warn(`Storage.get failed for "${key}"`, err);
      return fallback;
    }
  },

  /** Write a JSON-serialisable value. */
  set(key, value) {
    try {
      localStorage.setItem(STORE_PREFIX + key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.warn(`Storage.set failed for "${key}"`, err);
      return false;
    }
  },

  remove(key) {
    localStorage.removeItem(STORE_PREFIX + key);
  },

  /** Every key currently used by the app (unprefixed). */
  keys() {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith(STORE_PREFIX))
      .map((k) => k.replace(STORE_PREFIX, ''));
  },

  /** Bundle the whole app state up for export/backup. */
  exportAll() {
    const dump = {};
    this.keys().forEach((k) => { dump[k] = this.get(k); });
    return {
      app: 'malaga-adventure',
      exportedAt: new Date().toISOString(),
      data: dump,
    };
  },

  /** Restore a bundle produced by exportAll(). */
  importAll(bundle) {
    if (!bundle || typeof bundle.data !== 'object') {
      throw new Error('That file doesn\u2019t look like a Málaga Adventure backup.');
    }
    Object.entries(bundle.data).forEach(([k, v]) => this.set(k, v));
    return true;
  },

  clearAll() {
    this.keys().forEach((k) => this.remove(k));
  },
};

// Toggle a value inside a stored array (used for visited / favourite ids).
function toggleInSet(key, id) {
  const set = new Set(Storage.get(key, []));
  if (set.has(id)) set.delete(id); else set.add(id);
  Storage.set(key, [...set]);
  return set.has(id);
}

function isInSet(key, id) {
  return Storage.get(key, []).includes(id);
}
