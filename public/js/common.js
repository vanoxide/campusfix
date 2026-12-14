// common.js - small helpers used by every page

// Turn a status code into a readable label
const STATUS_LABELS = {
  'open': 'Open',
  'in-progress': 'In Progress',
  'resolved': 'Resolved',
};

// Make text safe before putting it inside HTML (stops HTML/script injection)
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}

// Show a date like "14/12/2026"
function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-GB');
}

// Show "Admin Login" or "Logout (admin)" in the navigation bar
async function updateNav() {
  const link = document.getElementById('auth-link');
  if (!link) return;

  const res = await fetch('/api/me');
  const data = await res.json();

  if (data.admin) {
    link.textContent = 'Logout (' + data.admin + ')';
    link.href = '#';
    link.onclick = async (e) => {
      e.preventDefault();
      await fetch('/api/logout', { method: 'POST' });
      window.location.reload();
    };
  }
  return data.admin;
}

updateNav();
