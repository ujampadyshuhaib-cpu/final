const jwt = require("jsonwebtoken");
const pool = require("../database/db");

async function requireAdmin(req, res, next) {
  const header = req.get("authorization") || "";
  const match = header.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) return res.status(401).json({ error: "Administrator authentication is required." });

  let claims;
  try {
    claims = jwt.verify(match[1], process.env.JWT_SECRET, {
      issuer: "saadiya-cricket-api",
      audience: "saadiya-cricket-admin",
    });
    const id = Number(claims.sub);
    if (!Number.isSafeInteger(id) || id < 1 || typeof claims.email !== "string" || typeof claims.jti !== "string") {
      return res.status(401).json({ error: "Your session is invalid. Sign in again." });
    }
  } catch {
    return res.status(401).json({ error: "Your session is invalid or has expired. Sign in again." });
  }

  try {
    const session = await pool.query(
      `SELECT 1
       FROM admin_sessions
       WHERE id = $1 AND admin_id = $2 AND revoked_at IS NULL AND expires_at > NOW()`,
      [claims.jti, Number(claims.sub)],
    );
    if (!session.rowCount) {
      return res.status(401).json({ error: "Your session is invalid or has expired. Sign in again." });
    }
    req.admin = { id: Number(claims.sub), email: claims.email, sessionId: claims.jti };
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { requireAdmin };
