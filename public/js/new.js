// new.js - J2: send the "Report a Problem" form to the server
import { createRequest } from './api.js';
import { showMessage, updateNav } from './common.js';

const form = document.getElementById('request-form');
const submitButton = form.querySelector('button');

// Put each error next to its field. An empty object clears all errors.
function showErrors(errors) {
  for (const span of form.querySelectorAll('.error')) {
    const field = span.id.replace('error-', '');
    span.textContent = errors[field] || '';
    form.elements[field].setAttribute('aria-invalid', field in errors);
  }
  // Move the keyboard focus to the first wrong field
  form.querySelector('[aria-invalid="true"]')?.focus();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();   // stop the normal page reload

  // Read all form fields into an object: { title: "...", building: "...", ... }
  const data = Object.fromEntries(new FormData(form));

  submitButton.disabled = true;      // a double click must not send two requests
  const result = await createRequest(data);
  submitButton.disabled = false;

  if (result.ok) {
    showErrors({});
    form.reset();
    showMessage(`Request #${result.data.id} was submitted successfully. `, 'success');
    const link = document.createElement('a');
    link.href = 'request.html?id=' + result.data.id;
    link.textContent = 'View your request';
    document.getElementById('message').append(link);
  } else if (result.data.errors) {
    showMessage('Please fix the errors below.', 'fail');
    showErrors(result.data.errors);
  } else {
    showMessage(result.data.error, 'fail');
  }
});

updateNav();
