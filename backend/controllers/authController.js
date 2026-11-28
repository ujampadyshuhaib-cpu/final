const bcrypt = require("bcryptjs");
const { randomUUID } = require("node:crypto");
const jwt = require("jsonwebtoken");
const pool = require("../database/db");

const dummyPasswordHash = bcrypt.hashSync("not-a-valid-administrator-password", 12);

async function login(req, res, next) {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!email || email.length > 254 || !password || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(401).json({ error: "Email or password is incorrect." });
  }
  try {
    const result = await pool.query(
      `SELECT id, email, password_hash
       FROM admin_accounts
       WHERE lower(email) = $1`,
      [email],
    );
    const admin = result.rows[0];
    const passwordMatches = await bcrypt.compare(password, admin ? admin.password_hash : dummyPasswordHash);
    if (!admin || !passwordMatches) {
      return res.status(401).json({ error: "Email or password is incorrect." });
    }

    const sessionId = randomUUID();
    const token = jwt.sign(
      { email: admin.email },
      process.env.JWT_SECRET,
      {
        subject: String(admin.id),
        jwtid: sessionId,
        expiresIn: "8h",
        issuer: "saadiya-cricket-api",
        audience: "saadiya-cricket-admin",
      },
    );
    await pool.query("DELETE FROM admin_sessions WHERE expires_at < NOW() - INTERVAL '30 days'");
    await pool.query(
      `INSERT INTO admin_sessions (id, admin_id, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '8 hours')`,
      [sessionId, admin.id],
    );
    return res.json({ token, expiresIn: 28_800, admin: { email: admin.email } });
  } catch (error) {
    return next(error);
  }
}

async function me(req, res, next) {
  try {
    const result = await pool.query(
      "SELECT email FROM admin_accounts WHERE id = $1",
      [req.admin.id],
    );
    if (!result.rowCount) return res.status(401).json({ error: "Administrator account is no longer available." });
    return res.json({ admin: { email: result.rows[0].email } });
  } catch (error) {
    return next(error);
  }
}

async function logout(req, res, next) {
  try {
    await pool.query(
      `UPDATE admin_sessions
       SET revoked_at = NOW()
       WHERE id = $1 AND admin_id = $2 AND revoked_at IS NULL`,
      [req.admin.sessionId, req.admin.id],
    );
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

module.exports = { login, me, logout };
