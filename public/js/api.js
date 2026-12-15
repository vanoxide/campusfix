// api.js - the only file that talks to the server

// Sends a request and returns { ok, status, data }
async function send(method, url, body) {
  const options = { method };
  if (body) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }
  try {
    const res = await fetch(url, options);
    const data = res.status === 204 ? null : await res.json();   // 204 has no body
    return { ok: res.ok, status: res.status, data };
  } catch {
    // The server is off, or the answer was not JSON
    return { ok: false, status: 0, data: { error: 'Could not reach the server. Please try again.' } };
  }
}

export const getRequests   = (filters)  => send('GET', '/api/requests?' + new URLSearchParams(filters));
export const getRequest    = (id)       => send('GET', '/api/requests/' + encodeURIComponent(id));
export const createRequest = (data)     => send('POST', '/api/requests', data);
export const updateRequest = (id, data) => send('PATCH', '/api/requests/' + encodeURIComponent(id), data);
export const deleteRequest = (id)       => send('DELETE', '/api/requests/' + encodeURIComponent(id));
export const login         = (data)     => send('POST', '/api/login', data);
export const logout        = ()         => send('POST', '/api/logout');
export const getMe         = ()         => send('GET', '/api/me');
