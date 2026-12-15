// list.js - J1: load, search and filter the requests
// Flow:  event -> change the state -> render() draws the page from the state
import { getRequests } from './api.js';
import { STATUS_LABELS, escapeHtml, formatDate, updateNav } from './common.js';

const filterForm = document.getElementById('filters');
const list = document.getElementById('request-list');
const message = document.getElementById('list-message');

// Everything the page shows comes from this object
const state = {
  filters: { search: '', building: '', category: '', status: '' },
  requests: [],
  loading: true,
  error: '',
};

// Derived data: the message is worked out from the state, not stored
function getMessage() {
  if (state.loading) return 'Loading...';
  if (state.error) return state.error;
  if (state.requests.length === 0) return 'No requests found.';
  return state.requests.length + ' request(s) found.';
}

function cardHtml(r) {
  return `
    <li>
      <a class="card" href="request.html?id=${r.id}">
        <h2>#${r.id} ${escapeHtml(r.title)}</h2>
        <p>Building ${escapeHtml(r.building)} - Room ${escapeHtml(r.room)}</p>
        <p>${escapeHtml(r.category)}</p>
        <p>Reported: ${formatDate(r.created_at)}</p>
        <span class="badge ${r.status}">${STATUS_LABELS[r.status]}</span>
      </a>
    </li>`;
}

function render() {
  message.textContent = getMessage();
  list.innerHTML = state.requests.map(cardHtml).join('');
}

let lastCall = 0;

async function loadRequests() {
  const thisCall = ++lastCall;
  state.loading = true;
  render();

  const result = await getRequests(state.filters);
  if (thisCall !== lastCall) return;   // the user typed again: ignore this older answer

  state.loading = false;
  state.error = result.ok ? '' : result.data.error;
  state.requests = result.ok ? result.data : [];
  render();
}

// "input" fires when the user types or chooses another option
filterForm.addEventListener('input', () => {
  state.filters = Object.fromEntries(new FormData(filterForm));
  loadRequests();
});
filterForm.addEventListener('submit', (event) => event.preventDefault());   // Enter must not reload

updateNav();
loadRequests();
