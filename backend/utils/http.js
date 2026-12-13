// An error that carries an HTTP status code.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Sends errors from async controllers to the central error handler.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Makes sure required text fields are present and really are text.
// (This also blocks injection such as {"email": {"$ne": null}}.)
function requireStrings(body, fields) {
  for (const field of fields) {
    if (typeof body?.[field] !== 'string' || !body[field].trim()) {
      throw new HttpError(400, `${field} is required`);
    }
  }
}

// Copies only the allowed fields, so users cannot set things like bookedCount.
function pick(body, fields) {
  const out = {};
  for (const f of fields) if (body?.[f] !== undefined) out[f] = body[f];
  return out;
}

// Makes user text safe to use inside a search pattern.
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { HttpError, asyncHandler, requireStrings, pick, escapeRegex };
