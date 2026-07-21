/**
 * app.js
 * Shared boot logic for every page: navigation state, toasts, countdowns,
 * PWA install prompt, and small formatting helpers.
 */

// ------------------------------- Toasts -------------------------------
function showToast(message, type = 'info') {
  let host = document.getElementById('toast-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toast-host';
    host.className = 'toast-host';
    document.body.appendChild(host);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  host.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('toast--visible'));
  setTimeout(() => {
    toast.classList.remove('toast--visible');
    setTimeout(() => toast.remove(), 300);
  }, 2600);
}

// --------------------------- Nav active state ---------------------------
function markActiveNav() {
  const page = document.body.dataset.page;
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === page) link.classList.add('is-active');
  });
}

// ------------------------------ Countdown ------------------------------
function formatCountdown(targetDate) {
  const now = new Date();
  const target = new Date(targetDate);
  let diff = target - now;
  const past = diff < 0;
  diff = Math.abs(diff);

  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);

  return { days, hours, minutes, seconds, past };
}

function startCountdown(el, targetDate, { onTick } = {}) {
  function tick() {
    const c = formatCountdown(targetDate);
    if (onTick) onTick(c, el);
    else if (el) {
      el.textContent = c.past
        ? 'Underway'
        : `${c.days}d ${c.hours}h ${c.minutes}m`;
    }
  }
  tick();
  return setInterval(tick, 1000 * 30);
}

// --------------------------- Sunset countdown ---------------------------
// Málaga in late July: sunset is consistently around 21:15 local time.
// We treat that as a fixed daily estimate rather than calling a paid API.
function nextSunset() {
  const now = new Date();
  const sunset = new Date(now);
  sunset.setHours(21, 15, 0, 0);
  if (now > sunset) sunset.setDate(sunset.getDate() + 1);
  return sunset;
}

// ------------------------------ Date helpers ------------------------------
function tripDayNumber() {
  const start = new Date(TRIP_INFO.tripStart + 'T00:00:00');
  const now = new Date();
  const diff = Math.floor((now - start) / 86400000) + 1;
  return diff;
}

function formatDateLong(d) {
  return new Date(d).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
}

// ------------------------------ PWA install ------------------------------
let deferredInstallPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const btn = document.getElementById('install-btn');
  if (btn) btn.hidden = false;
});

function wireInstallButton() {
  const btn = document.getElementById('install-btn');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    if (!deferredInstallPrompt) {
      showToast('Use your browser\u2019s "Add to Home Screen" option.');
      return;
    }
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    btn.hidden = true;
  });
}

// ------------------------------ Service worker ------------------------------
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    // Path is relative so the app works from a GitHub Pages subpath too.
    navigator.serviceWorker.register('service-worker.js').catch((err) => {
      console.warn('Service worker registration failed', err);
    });
  }
}

// ------------------------------ Mobile menu ------------------------------
function wireMobileMenu() {
  const toggle = document.getElementById('menu-toggle');
  const nav = document.getElementById('primary-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', () => {
    nav.classList.toggle('is-open');
  });
}

// ------------------------------ Category badges ------------------------------
const CATEGORY_META = {
  food: { icon: '🍽️', label: 'Food' },
  landmark: { icon: '🏛️', label: 'Landmark' },
  viewpoint: { icon: '🌅', label: 'Viewpoint' },
  nature: { icon: '🌿', label: 'Nature' },
  transport: { icon: '🚌', label: 'Transport' },
  rest: { icon: '🛏️', label: 'Rest' },
  nightlife: { icon: '🌃', label: 'Nightlife' },
  beach: { icon: '🏖️', label: 'Beach' },
};

// ------------------------------ City grouping (Málaga vs Barcelona) ------------------------------
// Every stop id already follows a prefix convention: Málaga stops are
// 'd1-'..'d4-', Barcelona stops are 'bcn-'. That's used here instead of
// adding a redundant field to every one of the 95 stop objects.
const CITIES = {
  malaga: { key: 'malaga', label: 'Málaga', icon: '🏛️', days: [1, 2, 3, 4] },
  barcelona: { key: 'barcelona', label: 'Barcelona', icon: '🏙️', days: [4, 5, 6, 7, 8] },
};

function getCity(stop) {
  return stop.id.startsWith('bcn-') ? 'barcelona' : 'malaga';
}

/** Which city today's date falls in, based on TRIP_INFO.tripStart. Returns null before/after the trip. */
function currentCityKey() {
  const day = tripDayNumber();
  if (day < 1) return null;
  if (day <= 3) return 'malaga';
  if (day === 4) return 'malaga'; // transition day — still shows as Málaga until the flight; Barcelona stops are reachable via the toggle
  if (day <= 8) return 'barcelona';
  return null;
}

/** Reads ?city=malaga|barcelona from the URL, if present. */
function cityFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const c = params.get('city');
  return CITIES[c] ? c : null;
}



// Cached last-known device position, shared across every page/card once fetched.
let userLocation = Storage.get('last_known_location', null); // { lat, lng, fetchedAt }

/** Haversine distance in kilometres between two lat/lng points. */
function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/** Find the closest entry in NEARBY_STATIONS to a given point. */
function findNearestStation(lat, lng) {
  if (typeof NEARBY_STATIONS === 'undefined' || !NEARBY_STATIONS.length) return null;
  let best = null;
  let bestDist = Infinity;
  NEARBY_STATIONS.forEach((s) => {
    const d = haversineKm(lat, lng, s.lat, s.lng);
    if (d < bestDist) { bestDist = d; best = s; }
  });
  return best ? { station: best, distanceKm: bestDist } : null;
}

const STATION_ICON = { metro: 'fa-train-subway', train: 'fa-train', bus: 'fa-bus', airport: 'fa-plane' };

/**
 * Build a Google Maps directions URL. If an origin is supplied it's used
 * explicitly; otherwise Google Maps defaults to the device's current
 * location when the link is opened on a phone — no geolocation permission
 * needed at all for that default case.
 */
function directionsUrl(destLat, destLng, mode, origin) {
  const params = new URLSearchParams({
    api: '1',
    destination: `${destLat},${destLng}`,
    travelmode: mode,
  });
  if (origin) params.set('origin', `${origin.lat},${origin.lng}`);
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

/** Ask the browser for the device's current position (one-shot, not a watch). */
function requestUserLocation() {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation isn\u2019t available on this device/browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        userLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          fetchedAt: new Date().toISOString(),
        };
        Storage.set('last_known_location', userLocation);
        document.dispatchEvent(new CustomEvent('userLocationUpdated', { detail: userLocation }));
        resolve(userLocation);
      },
      (err) => reject(err),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  });
}

/** Wire the shared "Use my location" button present in the header of every page. */
function wireLocationButton() {
  const btn = document.getElementById('locate-btn');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    btn.classList.add('is-loading');
    try {
      await requestUserLocation();
      showToast('Location updated — distances and directions now use it.', 'success');
    } catch (err) {
      showToast(err.message || 'Couldn\u2019t get your location — directions will open using your device\u2019s default location instead.', 'error');
    } finally {
      btn.classList.remove('is-loading');
    }
  });
}

/**
 * Renders the shared "Get there" widget markup for a stop: nearest station
 * line plus Walk / Transit / Taxi buttons. Used by both the timeline cards
 * and the map popups so the behaviour stays identical everywhere.
 */
function renderGetThereWidget(lat, lng, idPrefix) {
  if (!lat || !lng) return '';
  const nearest = findNearestStation(lat, lng);
  const nearestLine = nearest
    ? `<div class="get-there__nearest"><i class="fa-solid ${STATION_ICON[nearest.station.type] || 'fa-location-dot'}"></i> Nearest: ${nearest.station.name} — ~${nearest.distanceKm.toFixed(1)} km</div>`
    : '';
  return `
    <div class="get-there" data-lat="${lat}" data-lng="${lng}" data-id="${idPrefix}">
      ${nearestLine}
      <div class="get-there__buttons">
        <button class="btn btn--ghost btn--sm" data-getthere="walking"><i class="fa-solid fa-person-walking"></i> Walk</button>
        <button class="btn btn--ghost btn--sm" data-getthere="transit"><i class="fa-solid fa-bus"></i> Transit</button>
        <button class="btn btn--ghost btn--sm" data-getthere="driving"><i class="fa-solid fa-taxi"></i> Taxi</button>
      </div>
    </div>`;
}

/** Delegated click handling for every "Get there" widget on the page. */
function wireGetThereWidgets(root = document) {
  root.querySelectorAll('.get-there').forEach((widget) => {
    if (widget.dataset.wired) return;
    widget.dataset.wired = '1';
    const lat = parseFloat(widget.dataset.lat);
    const lng = parseFloat(widget.dataset.lng);
    widget.querySelectorAll('[data-getthere]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const mode = btn.dataset.getthere;
        const url = directionsUrl(lat, lng, mode, userLocation);
        window.open(url, '_blank', 'noopener');
      });
    });
  });
}


document.addEventListener('DOMContentLoaded', () => {
  markActiveNav();
  wireInstallButton();
  wireMobileMenu();
  registerServiceWorker();
  initThemeToggle();
  wireLocationButton();
  wireGetThereWidgets();
});
