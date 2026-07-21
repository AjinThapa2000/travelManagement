/**
 * timeline.js
 * Renders the vertical trip timeline on itinerary.html from TRIP_STOPS.
 * Handles visited checkboxes, favourites, per-stop personal notes, and
 * two layers of filtering: city (Málaga / Barcelona / All) and day.
 */

const DAY_LABELS = {
  1: 'Day 1 · Fri 25 Jul — Málaga Old Town & Sunset',
  2: 'Day 2 · Sat 26 Jul — Caminito del Rey (Guided Tour)',
  3: 'Day 3 · Sun 27 Jul — Frigiliana + Nerja (Guided Tour)',
  4: 'Day 4 · Mon 28 Jul — Málaga → Barcelona (Gaudí evening)',
  5: 'Day 5 · Tue 29 Jul — Park Güell & Sagrada Família',
  6: 'Day 6 · Wed 30 Jul — Gothic Quarter',
  7: 'Day 7 · Thu 31 Jul — Montserrat Day Trip',
  8: 'Day 8 · Fri 1 Aug — Departure',
};

// Current filter state for this page.
let currentCity = 'all'; // 'all' | 'malaga' | 'barcelona'
let currentDay = 'all';  // 'all' | 1..8

function detailRow(icon, label, value) {
  if (!value || value === '—') return '';
  return `
    <div class="detail-row">
      <i class="fa-solid ${icon}"></i>
      <span class="detail-row__label">${label}</span>
      <span class="detail-row__value">${value}</span>
    </div>`;
}

function renderStopCard(stop, visited, favourites) {
  const meta = CATEGORY_META[stop.category] || { icon: '📍', label: stop.category };
  const isVisited = visited.has(stop.id);
  const isFav = favourites.has(stop.id);
  const savedNote = Storage.get('note_' + stop.id, '');

  return `
  <li class="timeline-item ${isVisited ? 'timeline-item--visited' : ''}" data-id="${stop.id}" data-day="${stop.day}">
    <div class="timeline-item__rail">
      <span class="timeline-item__time">${stop.time}</span>
      <span class="timeline-item__dot">${meta.icon}</span>
    </div>
    <div class="timeline-card glass">
      <div class="timeline-card__head">
        <div>
          <span class="chip chip--${stop.category}">${meta.icon} ${meta.label}</span>
          <h3>${stop.title}</h3>
          <p class="timeline-card__location"><i class="fa-solid fa-location-dot"></i> ${stop.location}</p>
        </div>
        <div class="timeline-card__actions">
          <button class="icon-btn fav-btn ${isFav ? 'is-active' : ''}" data-action="fav" aria-pressed="${isFav}" title="Favourite">
            <i class="fa-solid fa-star"></i>
          </button>
          <label class="visited-check" title="Mark as visited">
            <input type="checkbox" data-action="visited" ${isVisited ? 'checked' : ''} />
            <span></span>
          </label>
        </div>
      </div>

      <p class="timeline-card__desc">${stop.description}</p>

      <div class="timeline-card__details">
        ${detailRow('fa-hourglass-half', 'Duration', stop.duration)}
        ${detailRow('fa-route', 'Distance', stop.distanceFromPrev)}
        ${detailRow('fa-person-walking', 'Walking time', stop.walkingTime)}
        ${detailRow('fa-bus', 'Transport', stop.transport)}
        ${detailRow('fa-bus', 'Bus number', stop.busNumber)}
        ${detailRow('fa-train', 'Train info', stop.trainInfo)}
        ${detailRow('fa-coins', 'Estimated cost', stop.cost)}
        ${detailRow('fa-ticket', 'Ticket price', stop.ticketPrice)}
        ${detailRow('fa-clock', 'Opening hours', stop.hours)}
        ${detailRow('fa-people-line', 'Queue advice', stop.queueAdvice)}
        ${detailRow('fa-cloud-sun', 'Weather advice', stop.weatherAdvice)}
        ${detailRow('fa-star-half-stroke', 'Best visiting time', stop.bestTime)}
        ${detailRow('fa-camera', 'Photography tip', stop.photoTip)}
        ${detailRow('fa-video', 'Video idea', stop.videoIdea)}
        ${detailRow('fa-helicopter', 'Drone', stop.drone ? `${stop.drone} — ${stop.droneNote || ''}` : '')}
      </div>

      <div class="timeline-card__links">
        ${stop.gmaps ? `<a class="btn btn--ghost" href="${stop.gmaps}" target="_blank" rel="noopener"><i class="fa-solid fa-map-location-dot"></i> Google Maps</a>` : ''}
        ${stop.website ? `<a class="btn btn--ghost" href="${stop.website}" target="_blank" rel="noopener"><i class="fa-solid fa-globe"></i> Website</a>` : ''}
      </div>

      ${renderGetThereWidget(stop.lat, stop.lng, stop.id)}

      <details class="timeline-card__notes">
        <summary>Personal notes</summary>
        <textarea data-action="note" placeholder="Jot something down for this stop…">${savedNote}</textarea>
      </details>
    </div>
  </li>`;
}

/** Rebuilds the day-tab row to only show the days that belong to the selected city. */
function renderDayTabsForCity(city) {
  const host = document.getElementById('day-tabs');
  if (!host) return;

  const days = city === 'all'
    ? [1, 2, 3, 4, 5, 6, 7, 8]
    : CITIES[city].days;

  // If the previously-selected day doesn't exist in this city, fall back to "all".
  if (currentDay !== 'all' && !days.includes(Number(currentDay))) currentDay = 'all';

  host.innerHTML = `<button class="day-tab ${currentDay === 'all' ? 'is-active' : ''}" data-day="all">All days</button>` +
    days.map((d) => `<button class="day-tab ${String(currentDay) === String(d) ? 'is-active' : ''}" data-day="${d}">Day ${d}${d === 4 ? ' ✈️' : ''}</button>`).join('');

  host.querySelectorAll('.day-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      host.querySelectorAll('.day-tab').forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      currentDay = tab.dataset.day;
      renderTimeline();
    });
  });
}

/** Wires the Málaga / Barcelona / All city toggle. */
function wireCityFilter() {
  const host = document.getElementById('city-tabs');
  if (!host) return;
  host.querySelectorAll('.city-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      host.querySelectorAll('.city-tab').forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      currentCity = tab.dataset.city;
      currentDay = 'all';
      renderDayTabsForCity(currentCity);
      renderTimeline();
    });
  });
}

function setInitialCity(city) {
  currentCity = city;
  const host = document.getElementById('city-tabs');
  if (!host) return;
  host.querySelectorAll('.city-tab').forEach((t) => t.classList.toggle('is-active', t.dataset.city === city));
}

function renderTimeline() {
  const list = document.getElementById('timeline-list');
  if (!list) return;
  const visited = getVisitedIds();
  const favourites = new Set(Storage.get('favourites', []));

  const filtered = TRIP_STOPS.filter((s) => {
    const cityMatch = currentCity === 'all' || getCity(s) === currentCity;
    const dayMatch = currentDay === 'all' || s.day === Number(currentDay);
    return cityMatch && dayMatch;
  });

  const days = [...new Set(filtered.map((s) => s.day))].sort((a, b) => a - b);
  let html = '';
  if (!filtered.length) {
    html = '<li class="empty-state">No stops match this filter yet.</li>';
  } else {
    days.forEach((day) => {
      const stopsForDay = filtered.filter((s) => s.day === day);
      html += `<li class="timeline-day-heading">${DAY_LABELS[day] || `Day ${day}`}</li>`;
      html += stopsForDay.map((s) => renderStopCard(s, visited, favourites)).join('');
    });
  }
  list.innerHTML = html;
  wireTimelineEvents();
  wireGetThereWidgets(list);
  updateProgressSummary();
}

function wireTimelineEvents() {
  document.querySelectorAll('.timeline-item').forEach((item) => {
    const id = item.dataset.id;

    const visitedInput = item.querySelector('[data-action="visited"]');
    visitedInput?.addEventListener('change', () => {
      toggleInSet('visited', id);
      item.classList.toggle('timeline-item--visited', visitedInput.checked);
      updateProgressSummary();
      const fresh = newlyUnlockedSinceLastCheck();
      fresh.forEach((a) => showToast(`Achievement unlocked: ${a.icon} ${a.label}`, 'success'));
      showToast(visitedInput.checked ? 'Marked as visited' : 'Marked as not visited');
    });

    const favBtn = item.querySelector('[data-action="fav"]');
    favBtn?.addEventListener('click', () => {
      const active = toggleInSet('favourites', id);
      favBtn.classList.toggle('is-active', active);
      favBtn.setAttribute('aria-pressed', active);
    });

    const noteArea = item.querySelector('[data-action="note"]');
    let noteTimer;
    noteArea?.addEventListener('input', () => {
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        Storage.set('note_' + id, noteArea.value);
      }, 500);
    });
  });
}

function updateProgressSummary() {
  const visited = getVisitedIds();
  const total = TRIP_STOPS.length;
  const done = TRIP_STOPS.filter((s) => visited.has(s.id)).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  document.querySelectorAll('[data-progress-count]').forEach((el) => {
    el.textContent = `${done}/${total}`;
  });
  document.querySelectorAll('[data-progress-pct]').forEach((el) => {
    el.textContent = `${pct}%`;
  });
  document.querySelectorAll('[data-progress-bar]').forEach((el) => {
    el.style.width = `${pct}%`;
  });
  document.querySelectorAll('[data-progress-ring]').forEach((el) => {
    const circumference = 2 * Math.PI * 52;
    el.style.strokeDasharray = `${circumference}`;
    el.style.strokeDashoffset = `${circumference * (1 - pct / 100)}`;
  });
}

function getNextActivity() {
  const now = new Date();
  const tripStart = new Date(TRIP_INFO.tripStart + 'T00:00:00');
  const dayIndex = Math.floor((now - tripStart) / 86400000) + 1;

  const upcoming = TRIP_STOPS.filter((s) => s.day === dayIndex).find((s) => {
    const [h, m] = s.time.split(':').map(Number);
    const stopTime = new Date(now);
    stopTime.setHours(h, m, 0, 0);
    return stopTime >= now;
  });
  return upcoming || TRIP_STOPS.find((s) => s.day === dayIndex) || TRIP_STOPS[0];
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('timeline-list')) {
    // Deep-link support: itinerary.html?city=barcelona jumps straight to that city's view.
    const urlCity = cityFromUrl() || 'all';
    setInitialCity(urlCity);
    wireCityFilter();
    renderDayTabsForCity(currentCity);
    renderTimeline();
  }
});
