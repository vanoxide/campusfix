// login.js - admin login form

const loginForm = document.getElementById('login-form');
const messageDiv = document.getElementById('message');

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const data = Object.fromEntries(new FormData(loginForm));

  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const result = await res.json();

  if (res.ok) {
    // Logged in: go back to the requests list
    window.location.href = 'index.html';
  } else {
    messageDiv.className = 'message fail';
    messageDiv.textContent = result.error;
  }
});
