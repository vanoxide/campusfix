// new.js - J2: send the "Report a Problem" form to the server

const form = document.getElementById('request-form');
const messageDiv = document.getElementById('message');

form.addEventListener('submit', async (event) => {
  event.preventDefault();   // stop the normal page reload

  // Clear old error messages
  document.querySelectorAll('.error').forEach((span) => (span.textContent = ''));
  messageDiv.className = 'message hidden';

  // Read all form fields into an object: { title: "...", building: "...", ... }
  const data = Object.fromEntries(new FormData(form));

  const res = await fetch('/api/requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const result = await res.json();

  if (res.status === 201) {
    // Success: show the new request number
    messageDiv.className = 'message success';
    messageDiv.innerHTML = `Request <strong>#${result.id}</strong> was submitted successfully.
      <a href="request.html?id=${result.id}">View it</a> or <a href="index.html">see all requests</a>.`;
    form.reset();
  } else {
    // 400: show each error next to its field
    for (const field in result.errors) {
      document.getElementById('error-' + field).textContent = result.errors[field];
    }
    messageDiv.className = 'message fail';
    messageDiv.textContent = 'Please fix the errors below.';
  }
});
