/**
 * map.js
 * Leaflet map for map.html — plots every TRIP_STOP plus accommodation,
 * stations and the airport. Supports two layers of filtering: city
 * (Málaga / Barcelona / All) and day, plus a walking-route polyline per day.
 */

const CATEGORY_COLOR = {
  food: '#E8A33D',
  landmark: '#2F7A78',
  viewpoint: '#E4574C',
  nature: '#4C9A6A',
  transport: '#6B7A8F',
  rest: '#9C8ACB',
  nightlife: '#B23A6B',
  beach: '#2F8FCB',
  stay: '#10262B',
  station: '#6B7A8F',
  airport: '#10262B',
};

function makeDivIcon(emoji, color) {
  return L.divIcon({
    className: 'map-pin',
    html: `<span class="map-pin__inner" style="background:${color}">${emoji}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -32],
  });
}

let map;
let dayLayerGroups = {};
let currentMapCity = 'all';
let currentMapDay = 'all';

function initMap() {
  const mapEl = document.getElementById('trip-map');
  if (!mapEl) return;

  map = L.map('trip-map', { zoomControl: true }).setView([36.75, -4.5], 11);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(map);

  // Accommodation + transport hubs — always visible, tagged by city so the
  // city switcher can hide the ones that don't belong to the current view.
  TRANSPORT_MARKERS.forEach((m) => {
    const emoji = m.type === 'stay' ? '🏠' : m.type === 'airport' ? '✈️' : '🚉';
    const city = m.id.includes('bcn') || m.name.toLowerCase().includes('barcelona') ? 'barcelona' : 'malaga';
    const marker = L.marker([m.lat, m.lng], { icon: makeDivIcon(emoji, CATEGORY_COLOR[m.type]) })
      .bindPopup(`<strong>${m.name}</strong>`);
    marker._cityKey = city;
    marker.addTo(map);
    marker._hubMarker = true;
  });

  // One layer group per day so filters can toggle them.
  [1, 2, 3, 4, 5, 6, 7, 8].forEach((day) => { dayLayerGroups[day] = L.layerGroup().addTo(map); });

  const visited = getVisitedIds();

  TRIP_STOPS.forEach((stop) => {
    if (!stop.lat || !stop.lng) return;
    const meta = CATEGORY_META[stop.category] || {};
    const color = CATEGORY_COLOR[stop.category] || '#333';
    const marker = L.marker([stop.lat, stop.lng], { icon: makeDivIcon(meta.icon || '📍', color) });

    const visitedBadge = visited.has(stop.id) ? '<span class="popup-badge">✓ Visited</span>' : '';
    marker.bindPopup(`
      <div class="map-popup">
        <span class="chip chip--${stop.category}">${meta.icon || ''} ${meta.label || stop.category}</span>
        ${visitedBadge}
        <h4>${stop.title}</h4>
        <p>${stop.description}</p>
        <p class="map-popup__meta"><i class="fa-solid fa-clock"></i> ${stop.hours || 'See itinerary'} &nbsp;·&nbsp; <i class="fa-solid fa-ticket"></i> ${stop.ticketPrice || stop.cost || 'Free'}</p>
        ${stop.gmaps ? `<a class="btn btn--ghost btn--sm" target="_blank" rel="noopener" href="${stop.gmaps}"><i class="fa-solid fa-map-location-dot"></i> Open in Google Maps</a>` : ''}
        ${renderGetThereWidget(stop.lat, stop.lng, stop.id)}
      </div>
    `);
    marker.addTo(dayLayerGroups[stop.day]);
  });

  // Day-by-day walking route polylines (straight-line approximation only —
  // real turn-by-turn routing needs a paid routing API, so treat this as a
  // rough visual guide and always confirm the real walking route on the day).
  [1, 2, 3, 4, 5, 6, 7, 8].forEach((day) => {
    const pts = TRIP_STOPS.filter((s) => s.day === day && s.lat && s.lng).map((s) => [s.lat, s.lng]);
    if (pts.length > 1) {
      L.polyline(pts, { color: dayColor(day), weight: 3, opacity: 0.55, dashArray: '6 6' }).addTo(dayLayerGroups[day]);
    }
  });

  wireCityFilter();
  renderMapDayTabs(currentMapCity);

  // Popup content is only attached to the DOM once opened — wire its
  // "Get there" buttons at that point rather than up front.
  map.on('popupopen', (e) => {
    wireGetThereWidgets(e.popup.getElement());
  });
}

function dayColor(day) {
  return {
    1: '#2F7A78', 2: '#E8A33D', 3: '#E4574C', 4: '#6B7A8F',
    5: '#9C8ACB', 6: '#4C9A6A', 7: '#B23A6B', 8: '#2F8FCB',
  }[day] || '#333';
}

/** Apply the current city + day filters to the day layer groups and the standalone hub markers, then fit the view. */
function applyMapFilters() {
  const cityDays = currentMapCity === 'all' ? [1, 2, 3, 4, 5, 6, 7, 8] : CITIES[currentMapCity].days;

  [1, 2, 3, 4, 5, 6, 7, 8].forEach((d) => {
    const inCity = cityDays.includes(d);
    const inDay = currentMapDay === 'all' || String(d) === String(currentMapDay);
    if (inCity && inDay) map.addLayer(dayLayerGroups[d]); else map.removeLayer(dayLayerGroups[d]);
  });

  map.eachLayer((layer) => {
    if (layer._hubMarker) {
      const show = currentMapCity === 'all' || layer._cityKey === currentMapCity;
      if (show && !map.hasLayer(layer)) layer.addTo(map);
      if (!show && map.hasLayer(layer)) map.removeLayer(layer);
    }
  });

  // Fit the view to whatever is visible.
  const visibleDays = currentMapDay === 'all' ? cityDays : [Number(currentMapDay)];
  const pts = TRIP_STOPS.filter((s) => visibleDays.includes(s.day) && s.lat && s.lng).map((s) => [s.lat, s.lng]);
  if (pts.length) {
    map.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 15 });
  }
}

/** Rebuilds the day-filter row to only show days that belong to the selected city. */
function renderMapDayTabs(city) {
  const host = document.getElementById('map-day-tabs');
  if (!host) return;
  const days = city === 'all' ? [1, 2, 3, 4, 5, 6, 7, 8] : CITIES[city].days;
  if (currentMapDay !== 'all' && !days.includes(Number(currentMapDay))) currentMapDay = 'all';

  host.innerHTML = `<button class="day-tab map-day-filter ${currentMapDay === 'all' ? 'is-active' : ''}" data-day="all">All days</button>` +
    days.map((d) => `<button class="day-tab map-day-filter ${String(currentMapDay) === String(d) ? 'is-active' : ''}" data-day="${d}">Day ${d}</button>`).join('');

  host.querySelectorAll('.map-day-filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      host.querySelectorAll('.map-day-filter').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      currentMapDay = btn.dataset.day;
      applyMapFilters();
    });
  });

  applyMapFilters();
}

function wireCityFilter() {
  const host = document.getElementById('map-city-tabs');
  if (!host) return;

  const urlCity = cityFromUrl();
  if (urlCity) {
    currentMapCity = urlCity;
    host.querySelectorAll('.city-tab').forEach((t) => t.classList.toggle('is-active', t.dataset.city === urlCity));
  }

  host.querySelectorAll('.city-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      host.querySelectorAll('.city-tab').forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      currentMapCity = tab.dataset.city;
      currentMapDay = 'all';
      renderMapDayTabs(currentMapCity);
    });
  });
}

document.addEventListener('DOMContentLoaded', initMap);
