const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeText, isValidText, escapeLikePattern } = require("../utils/helpers");
const { validateSubmission, validateTeamName, validateDashboardQuery } = require("../middleware/validationMiddleware");

function runMiddleware(middleware, req) {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  let nextCalled = false;
  middleware(req, res, () => { nextCalled = true; });
  return { req, res, nextCalled };
}

test("normalizeText trims text and applies Unicode NFC normalization", () => {
  assert.equal(normalizeText("  Cafe\u0301  "), "Café");
  assert.equal(normalizeText(42), "");
});

test("isValidText enforces length bounds and rejects control characters", () => {
  assert.equal(isValidText("Aisha Rahman", 2, 100), true);
  assert.equal(isValidText(" ", 2, 100), false);
  assert.equal(isValidText("A\nB", 2, 100), false);
  assert.equal(isValidText("Long", 1, 3), false);
});

test("escapeLikePattern treats search wildcards as literal characters", () => {
  assert.equal(escapeLikePattern("A_%\\B"), "A\\_\\%\\\\B");
});

test("submission validation trims and accepts a valid team choice", () => {
  const result = runMiddleware(validateSubmission, {
    body: { name: "  Aisha Rahman ", className: " B.Sc. Computer Science ", teamId: "2" },
  });
  assert.equal(result.nextCalled, true);
  assert.deepEqual(result.req.validatedSubmission, {
    name: "Aisha Rahman",
    className: "B.Sc. Computer Science",
    teamId: 2,
  });
});

test("submission validation rejects coercible but invalid team values", () => {
  const result = runMiddleware(validateSubmission, {
    body: { name: "Aisha Rahman", className: "BSc", teamId: true },
  });
  assert.equal(result.nextCalled, false);
  assert.equal(result.res.statusCode, 400);
});

test("team-name validation rejects blank names and invalid team IDs", () => {
  const blank = runMiddleware(validateTeamName, { params: { id: "1" }, body: { name: "  " } });
  const invalidId = runMiddleware(validateTeamName, { params: { id: "5" }, body: { name: "Falcons" } });
  assert.equal(blank.res.statusCode, 400);
  assert.equal(invalidId.res.statusCode, 400);
});

test("dashboard query rejects array parameters and bounds page size", () => {
  const arraySearch = runMiddleware(validateDashboardQuery, {
    query: { page: "1", limit: "50", search: ["a", "b"] },
  });
  const oversizedLimit = runMiddleware(validateDashboardQuery, {
    query: { page: "1", limit: "101" },
  });
  assert.equal(arraySearch.res.statusCode, 400);
  assert.equal(oversizedLimit.res.statusCode, 400);
});
