// login.js - admin login form
import { login } from './api.js';
import { showMessage, updateNav } from './common.js';

const form = document.getElementById('login-form');

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const result = await login(Object.fromEntries(new FormData(form)));
  if (result.ok) {
    window.location.href = 'index.html';   // logged in: go back to the list
  } else {
    showMessage(result.data.error, 'fail');
  }
});

updateNav();
