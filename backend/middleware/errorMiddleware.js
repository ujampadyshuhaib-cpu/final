function notFoundHandler(req, res) {
  res.status(404).json({ error: "The requested API endpoint was not found." });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body must contain valid JSON." });
  }
  if (error.code === "23503") {
    return res.status(400).json({ error: "The selected team is no longer available. Refresh and choose again." });
  }
  if (error.code === "23505") {
    return res.status(409).json({ error: "That team name is already in use." });
  }
  console.error("Unhandled API error:", error.message);
  return res.status(500).json({ error: "The service could not complete your request. Please try again later." });
}

module.exports = { notFoundHandler, errorHandler };
