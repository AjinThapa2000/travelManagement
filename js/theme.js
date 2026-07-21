/**
 * theme.js
 * Dark / light mode. Preference is saved so it persists across pages
 * and sessions. Defaults to the device's OS preference on first run.
 */

function getPreferredTheme() {
  const saved = Storage.get('theme');
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const toggle = document.getElementById('theme-toggle');
  if (toggle) toggle.setAttribute('aria-pressed', theme === 'dark');
}

function initThemeToggle() {
  applyTheme(getPreferredTheme());
  const toggle = document.getElementById('theme-toggle');
  if (!toggle) return;
  toggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    Storage.set('theme', next);
  });
}

// Apply immediately (before DOMContentLoaded) to avoid a flash of the wrong theme.
applyTheme(getPreferredTheme());
