require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");
const bcrypt = require("bcryptjs");
const pool = require("./db");

const seedTeams = [
  { id: 1, key: "saadiya-strikers", name: "Saadiya Strikers" },
  { id: 2, key: "falcon-xi", name: "Falcon XI" },
  { id: 3, key: "campus-warriors", name: "Campus Warriors" },
  { id: 4, key: "crescent-titans", name: "Crescent Titans" },
];

async function initialize() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL before initializing the database.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Set a valid ADMIN_EMAIL before initializing.");
  if (Buffer.byteLength(password, "utf8") < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("ADMIN_PASSWORD must be between 12 and 72 UTF-8 bytes.");
  }

  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(schema);
    for (const team of seedTeams) {
      await client.query(
        `INSERT INTO teams (id, team_key, name)
         VALUES ($1, $2, $3)
         ON CONFLICT (team_key) DO NOTHING`,
        [team.id, team.key, team.name],
      );
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const adminResult = await client.query(
      `INSERT INTO admin_accounts (email, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (lower(email))
       DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = NOW()
       RETURNING id`,
      [email, passwordHash],
    );
    await client.query("DELETE FROM admin_sessions WHERE admin_id = $1", [adminResult.rows[0].id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

initialize()
  .then(async () => {
    console.log("Database schema, teams, and administrator are ready.");
    await pool.end();
  })
  .catch(async (error) => {
    console.error("Database initialization failed:", error.message);
    await pool.end();
    process.exitCode = 1;
  });
