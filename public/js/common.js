// common.js - small helpers used by every page
import { getMe, logout } from './api.js';

// Status codes in order, with a readable label
export const STATUS_LABELS = {
  'open': 'Open',
  'in-progress': 'In Progress',
  'resolved': 'Resolved',
};

// Make text safe before putting it inside HTML (stops HTML/script injection)
export function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}

// Show a date like "14/12/2026, 10:30"
export function formatDate(isoString) {
  return new Date(isoString).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
}

// Show a green (success) or red (fail) message box and move the focus to it
export function showMessage(text, type) {
  const box = document.getElementById('message');
  box.className = 'message ' + type;
  box.textContent = text;
  box.focus();
}

// Turn the server's answer into one line of text
export function errorText(data) {
  return data.error || Object.values(data.errors).join(' ');
}

// Show "Admin Login" or "Logout (admin)" in the navigation bar.
// Returns the admin name, or null if nobody is logged in.
export async function updateNav() {
  const { data } = await getMe();
  if (!data.admin) return null;

  const link = document.getElementById('auth-link');
  link.textContent = 'Logout (' + data.admin + ')';
  link.href = '#';
  link.addEventListener('click', async (event) => {
    event.preventDefault();
    await logout();
    window.location.href = 'index.html';
  });
  return data.admin;
}
