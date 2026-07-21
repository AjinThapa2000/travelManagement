/**
 * notes.js
 * Personal travel journal: create, edit, delete, search and export entries.
 */

function getNotes() {
  return Storage.get('journal', []);
}

function saveNotes(list) {
  Storage.set('journal', list);
}

function renderNotes(filter = '') {
  const list = document.getElementById('notes-list');
  if (!list) return;
  const notes = getNotes()
    .filter((n) => !filter || n.title.toLowerCase().includes(filter.toLowerCase()) || n.body.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  if (!notes.length) {
    list.innerHTML = '<li class="empty-state">No journal entries yet — write your first one above.</li>';
    return;
  }

  list.innerHTML = notes.map((n) => `
    <li class="note-card glass" data-id="${n.id}">
      <div class="note-card__head">
        <h3>${n.title || 'Untitled entry'}</h3>
        <span class="note-card__date">${new Date(n.updatedAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <p>${n.body.replace(/\n/g, '<br>')}</p>
      <div class="note-card__actions">
        <button class="btn btn--ghost btn--sm" data-action="edit-note"><i class="fa-solid fa-pen"></i> Edit</button>
        <button class="btn btn--ghost btn--sm" data-action="delete-note"><i class="fa-solid fa-trash"></i> Delete</button>
      </div>
    </li>
  `).join('');

  wireNoteActions();
}

function wireNoteActions() {
  document.querySelectorAll('[data-action="delete-note"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.note-card').dataset.id;
      saveNotes(getNotes().filter((n) => n.id !== id));
      renderNotes(document.getElementById('notes-search')?.value || '');
      showToast('Entry deleted');
    });
  });
  document.querySelectorAll('[data-action="edit-note"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.note-card').dataset.id;
      const note = getNotes().find((n) => n.id === id);
      if (!note) return;
      const form = document.getElementById('note-form');
      form.title.value = note.title;
      form.body.value = note.body;
      form.dataset.editingId = id;
      form.scrollIntoView({ behavior: 'smooth' });
      form.title.focus();
    });
  });
}

function wireNoteForm() {
  const form = document.getElementById('note-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = form.title.value.trim();
    const body = form.body.value.trim();
    if (!body) { showToast('Write something before saving', 'error'); return; }

    const notes = getNotes();
    const editingId = form.dataset.editingId;
    if (editingId) {
      const idx = notes.findIndex((n) => n.id === editingId);
      if (idx >= 0) notes[idx] = { ...notes[idx], title, body, updatedAt: new Date().toISOString() };
      delete form.dataset.editingId;
    } else {
      notes.push({ id: 'note_' + Date.now(), title, body, updatedAt: new Date().toISOString() });
    }
    saveNotes(notes);
    form.reset();
    renderNotes();
    showToast('Entry saved');
  });

  document.getElementById('notes-search')?.addEventListener('input', (e) => renderNotes(e.target.value));

  document.getElementById('notes-export')?.addEventListener('click', () => {
    const notes = getNotes();
    const text = notes
      .sort((a, b) => new Date(a.updatedAt) - new Date(b.updatedAt))
      .map((n) => `## ${n.title || 'Untitled entry'}\n${new Date(n.updatedAt).toLocaleString('en-GB')}\n\n${n.body}\n`)
      .join('\n---\n\n');
    downloadTextFile('malaga-trip-journal.md', text || 'No entries yet.');
    showToast('Journal exported');
  });
}

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('notes-list')) {
    wireNoteForm();
    renderNotes();
  }
});
