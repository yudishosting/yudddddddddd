// Vercel catch-all function: handles every /api/* endpoint.
// The shared handler reads the original request path (for example /api/login).
const handler = require("./index");
module.exports = handler;
