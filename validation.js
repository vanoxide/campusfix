// validation.js
// The rules the server checks before it changes any data.

const BUILDINGS = ['A', 'B', 'C', 'D'];
const CATEGORIES = ['Electrical', 'IT/AV', 'Furniture', 'Plumbing', 'Other'];
const STATUSES = ['open', 'in-progress', 'resolved'];   // in this order

// Returns trimmed text. Anything that is not text (number, list, missing) becomes ''.
function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// J2: checks a new request.
// Returns the cleaned data and an object of errors (empty object = valid).
function validateNewRequest(body) {
  const data = {
    title: cleanText(body.title),
    building: cleanText(body.building),
    room: cleanText(body.room),
    category: cleanText(body.category),
    description: cleanText(body.description),
    reporter_name: cleanText(body.reporter_name),
    email: cleanText(body.email).toLowerCase(),
  };
  const errors = {};

  if (data.title.length < 5 || data.title.length > 100) errors.title = 'Title must be 5 to 100 characters.';
  if (!BUILDINGS.includes(data.building)) errors.building = 'Please choose a valid building.';
  if (data.room === '' || data.room.length > 20) errors.room = 'Room number is required (at most 20 characters).';
  if (!CATEGORIES.includes(data.category)) errors.category = 'Please choose a valid category.';
  if (data.description.length < 10 || data.description.length > 1000) {
    errors.description = 'Description must be 10 to 1000 characters.';
  }
  if (data.reporter_name === '' || data.reporter_name.length > 100) {
    errors.reporter_name = 'Your name is required (at most 100 characters).';
  }
  // some characters, then exactly @msa.edu.eg at the end
  if (!/^[^\s@]+@msa\.edu\.eg$/.test(data.email) || data.email.length > 100) {
    errors.email = 'Email must be a university email ending with @msa.edu.eg.';
  }
  return { data, errors };
}

// J3: checks an admin update.
function validateUpdate(body) {
  const data = { status: cleanText(body.status), admin_note: cleanText(body.admin_note) };
  const errors = {};

  if (!STATUSES.includes(data.status)) errors.status = 'Status must be open, in-progress or resolved.';
  if (data.admin_note.length > 300) errors.admin_note = 'Note must be at most 300 characters.';
  if (data.status === 'resolved' && data.admin_note === '') {
    errors.admin_note = 'Write a short note explaining how the problem was resolved.';
  }
  return { data, errors };
}

// BUSINESS RULE: a request only moves forward (Open -> In Progress -> Resolved).
// Staying on the same status is allowed, so the note can be edited.
function canChangeStatus(oldStatus, newStatus) {
  return STATUSES.indexOf(newStatus) >= STATUSES.indexOf(oldStatus);
}

module.exports = { cleanText, validateNewRequest, validateUpdate, canChangeStatus };
