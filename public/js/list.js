// list.js - J1: load, search and filter the requests

const searchInput = document.getElementById('search');
const buildingSelect = document.getElementById('building');
const categorySelect = document.getElementById('category');
const statusSelect = document.getElementById('status');
const listDiv = document.getElementById('request-list');
const emptyText = document.getElementById('empty');

async function loadRequests() {
  // Build the query string, e.g. ?status=open&building=B
  const params = new URLSearchParams();
  if (searchInput.value)    params.append('search', searchInput.value);
  if (buildingSelect.value) params.append('building', buildingSelect.value);
  if (categorySelect.value) params.append('category', categorySelect.value);
  if (statusSelect.value)   params.append('status', statusSelect.value);

  const res = await fetch('/api/requests?' + params.toString());
  const requests = await res.json();

  // Show "No requests found" if the list is empty
  if (requests.length === 0) {
    listDiv.innerHTML = '';
    emptyText.classList.remove('hidden');
    return;
  }
  emptyText.classList.add('hidden');

  // One card per request; clicking it opens the details page
  let html = '';
  for (const r of requests) {
    html += `
      <a class="card" href="request.html?id=${r.id}">
        <h3>#${r.id} ${escapeHtml(r.title)}</h3>
        <p>Building ${escapeHtml(r.building)} - Room ${escapeHtml(r.room)}</p>
        <p>${escapeHtml(r.category)}</p>
        <p>Reported: ${formatDate(r.created_at)}</p>
        <span class="badge ${r.status}">${STATUS_LABELS[r.status]}</span>
      </a>`;
  }
  listDiv.innerHTML = html;
}

// Reload the list whenever the user types or changes a filter
searchInput.addEventListener('input', loadRequests);
buildingSelect.addEventListener('change', loadRequests);
categorySelect.addEventListener('change', loadRequests);
statusSelect.addEventListener('change', loadRequests);

loadRequests();
