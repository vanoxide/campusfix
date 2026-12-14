// request.js - show one request, and let the admin update it (J3)

// Read the id from the address bar: request.html?id=5
const id = new URLSearchParams(window.location.search).get('id');

const detailsDiv = document.getElementById('details');
const adminPanel = document.getElementById('admin-panel');
const updateForm = document.getElementById('update-form');
const statusSelect = document.getElementById('status');
const noteInput = document.getElementById('admin_note');
const messageDiv = document.getElementById('message');

// Draw the request details on the page
function showRequest(r) {
  detailsDiv.innerHTML = `
    <h1>#${r.id} ${escapeHtml(r.title)}</h1>
    <span class="badge ${r.status}">${STATUS_LABELS[r.status]}</span>
    <dl class="details">
      <dt>Location</dt>     <dd>Building ${escapeHtml(r.building)} - Room ${escapeHtml(r.room)}</dd>
      <dt>Category</dt>     <dd>${escapeHtml(r.category)}</dd>
      <dt>Description</dt>  <dd>${escapeHtml(r.description)}</dd>
      <dt>Reported by</dt>  <dd>${escapeHtml(r.reporter_name)} (${escapeHtml(r.email)})</dd>
      <dt>Reported on</dt>  <dd>${formatDate(r.created_at)}</dd>
      <dt>Last updated</dt> <dd>${formatDate(r.updated_at)}</dd>
      <dt>Staff note</dt>   <dd>${r.admin_note ? escapeHtml(r.admin_note) : '-'}</dd>
    </dl>`;

  // Pre-fill the admin form with the current values
  statusSelect.value = r.status;
  noteInput.value = r.admin_note || '';
}

async function loadRequest() {
  const res = await fetch('/api/requests/' + id);
  if (res.status === 404) {
    detailsDiv.innerHTML = '<p class="empty">Request not found.</p>';
    return;
  }
  showRequest(await res.json());

  // Show the update panel only for logged-in admins
  const me = await (await fetch('/api/me')).json();
  if (me.admin) adminPanel.classList.remove('hidden');
}

// J3: send the new status and note to the server
updateForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const res = await fetch('/api/requests/' + id, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: statusSelect.value, admin_note: noteInput.value }),
  });
  const result = await res.json();

  if (res.ok) {
    showRequest(result);
    messageDiv.className = 'message success';
    messageDiv.textContent = 'Request updated.';
  } else {
    messageDiv.className = 'message fail';
    messageDiv.textContent = result.error || Object.values(result.errors).join(' ');
  }
});

loadRequest();
