/**
 * checklist.js
 * Interactive packing checklist grouped by category, persisted in
 * localStorage under 'packed' (array of PACKING_LIST ids).
 */

function getPackedIds() {
  return new Set(Storage.get('packed', []));
}

function renderPackingList() {
  const container = document.getElementById('packing-list');
  if (!container) return;
  const packed = getPackedIds();
  const categories = [...new Set(PACKING_LIST.map((i) => i.category))];

  container.innerHTML = categories.map((cat) => `
    <div class="packing-group glass">
      <h3>${cat}</h3>
      <ul>
        ${PACKING_LIST.filter((i) => i.category === cat).map((item) => `
          <li>
            <label class="check-row">
              <input type="checkbox" data-id="${item.id}" ${packed.has(item.id) ? 'checked' : ''} />
              <span>${item.label}</span>
            </label>
          </li>
        `).join('')}
      </ul>
    </div>
  `).join('');

  container.querySelectorAll('input[type="checkbox"]').forEach((box) => {
    box.addEventListener('change', () => {
      toggleInSet('packed', box.dataset.id);
      updatePackingProgress();
    });
  });

  updatePackingProgress();
}

function updatePackingProgress() {
  const packed = getPackedIds();
  const total = PACKING_LIST.length;
  const done = PACKING_LIST.filter((i) => packed.has(i.id)).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  document.querySelectorAll('[data-packing-count]').forEach((el) => { el.textContent = `${done}/${total}`; });
  document.querySelectorAll('[data-packing-pct]').forEach((el) => { el.textContent = `${pct}%`; });
  document.querySelectorAll('[data-packing-bar]').forEach((el) => { el.style.width = `${pct}%`; });
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('packing-list')) renderPackingList();
});
