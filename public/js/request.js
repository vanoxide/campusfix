// request.js - show one request, and let the admin update or delete it (J3)
import { getRequest, updateRequest, deleteRequest } from './api.js';
import { STATUS_LABELS, escapeHtml, formatDate, showMessage, errorText, updateNav } from './common.js';

// Read the id from the address bar: request.html?id=5
const id = new URLSearchParams(window.location.search).get('id') || '0';

const detailsDiv = document.getElementById('details');
const adminPanel = document.getElementById('admin-panel');
const updateForm = document.getElementById('update-form');
const statusSelect = document.getElementById('status');
const noteInput = document.getElementById('admin_note');

// Everything the page shows comes from this object
const state = { request: null, admin: null, error: '' };

// Derived data: the status can only stay the same or move forward
function allowedStatuses() {
  const all = Object.keys(STATUS_LABELS);
  return all.slice(all.indexOf(state.request.status));
}

function render() {
  const r = state.request;
  adminPanel.classList.toggle('hidden', !(state.admin && r));

  if (!r) {
    detailsDiv.innerHTML = `<h1>Request</h1><p class="empty">${escapeHtml(state.error)}</p>`;
    return;
  }

  // The server only sends the email to a logged-in admin
  const email = r.email ? ` (${escapeHtml(r.email)})` : '';

  detailsDiv.innerHTML = `
    <h1>#${r.id} ${escapeHtml(r.title)}</h1>
    <span class="badge ${r.status}">${STATUS_LABELS[r.status]}</span>
    <dl class="details">
      <dt>Location</dt>     <dd>Building ${escapeHtml(r.building)} - Room ${escapeHtml(r.room)}</dd>
      <dt>Category</dt>     <dd>${escapeHtml(r.category)}</dd>
      <dt>Description</dt>  <dd>${escapeHtml(r.description)}</dd>
      <dt>Reported by</dt>  <dd>${escapeHtml(r.reporter_name)}${email}</dd>
      <dt>Reported on</dt>  <dd>${formatDate(r.created_at)}</dd>
      <dt>Last updated</dt> <dd>${formatDate(r.updated_at)}</dd>
      <dt>Staff note</dt>   <dd>${escapeHtml(r.admin_note || '-')}</dd>
    </dl>`;

  // Fill the admin form with the current values
  statusSelect.innerHTML = allowedStatuses()
    .map((s) => `<option value="${s}">${STATUS_LABELS[s]}</option>`).join('');
  noteInput.value = r.admin_note || '';
}

async function loadPage() {
  state.admin = await updateNav();
  const result = await getRequest(id);
  if (result.ok) state.request = result.data;
  else state.error = result.data.error;
  render();
}

// J3: send the new status and note to the server
updateForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const result = await updateRequest(id, { status: statusSelect.value, admin_note: noteInput.value });
  if (result.ok) {
    state.request = result.data;
    render();
    showMessage('Request updated.', 'success');
  } else {
    showMessage(errorText(result.data), 'fail');
  }
});

document.getElementById('delete-button').addEventListener('click', async () => {
  if (!confirm('Delete this request permanently?')) return;

  const result = await deleteRequest(id);
  if (result.ok) window.location.href = 'index.html';
  else showMessage(errorText(result.data), 'fail');
});

loadPage();
