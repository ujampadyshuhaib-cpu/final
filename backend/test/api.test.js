const test = require("node:test");
const assert = require("node:assert/strict");

process.env.JWT_SECRET = "test-only-signing-key-with-at-least-32-bytes";
process.env.FRONTEND_ORIGINS = "https://game.example.test";

const pool = require("../database/db");
const { app } = require("../server");

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

test("admin data endpoints reject requests without an access token", async () => {
  const [dashboard, identity] = await Promise.all([
    fetch(`${baseUrl}/api/admin/dashboard`),
    fetch(`${baseUrl}/api/auth/me`),
  ]);
  assert.equal(dashboard.status, 401);
  assert.equal(identity.status, 401);
  assert.deepEqual(await dashboard.json(), { error: "Administrator authentication is required." });
});

test("CORS does not grant API access to unconfigured origins", async () => {
  const response = await fetch(`${baseUrl}/api/teams`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://untrusted.example.test",
      "Access-Control-Request-Method": "GET",
    },
  });
  assert.equal(response.headers.get("access-control-allow-origin"), null);
});
