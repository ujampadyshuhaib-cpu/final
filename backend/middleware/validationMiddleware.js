const { normalizeText, isValidText } = require("../utils/helpers");

function validateSubmission(req, res, next) {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const name = normalizeText(body.name);
  const className = normalizeText(body.className);
  const teamId = typeof body.teamId === "number"
    ? body.teamId
    : typeof body.teamId === "string" && /^[1-4]$/.test(body.teamId)
      ? Number(body.teamId)
      : NaN;

  if (!isValidText(name, 2, 100)) {
    return res.status(400).json({ error: "Enter a name between 2 and 100 characters." });
  }
  if (!isValidText(className, 1, 40)) {
    return res.status(400).json({ error: "Enter a class or course between 1 and 40 characters." });
  }
  if (!Number.isInteger(teamId) || teamId < 1 || teamId > 4) {
    return res.status(400).json({ error: "Choose one of the available teams." });
  }
  req.validatedSubmission = { name, className, teamId };
  return next();
}

function validateTeamName(req, res, next) {
  const name = normalizeText(req.body?.name);
  const teamId = Number(req.params.id);
  if (!Number.isInteger(teamId) || teamId < 1 || teamId > 4) {
    return res.status(400).json({ error: "Invalid team." });
  }
  if (!isValidText(name, 1, 60)) {
    return res.status(400).json({ error: "Team names must be between 1 and 60 characters." });
  }
  req.validatedTeam = { id: teamId, name };
  return next();
}

function validateDashboardQuery(req, res, next) {
  const { page: pageValue = "1", limit: limitValue = "50", teamId: teamIdValue, search: searchValue = "" } = req.query;
  if (typeof pageValue !== "string" || !/^[1-9]\d*$/.test(pageValue)
    || typeof limitValue !== "string" || !/^[1-9]\d*$/.test(limitValue)) {
    return res.status(400).json({ error: "Page and page size must be positive whole numbers." });
  }
  if (teamIdValue !== undefined && teamIdValue !== "" && (typeof teamIdValue !== "string" || !/^[1-4]$/.test(teamIdValue))) {
    return res.status(400).json({ error: "Choose one of the available teams." });
  }
  const page = Number(pageValue);
  const limit = Number(limitValue);
  const teamId = teamIdValue === undefined || teamIdValue === "" ? null : Number(teamIdValue);
  if (typeof searchValue !== "string") {
    return res.status(400).json({ error: "Search text must be a single string." });
  }
  const search = normalizeText(searchValue);

  if (!Number.isInteger(page) || page < 1 || page > 1_000_000) {
    return res.status(400).json({ error: "Invalid page number." });
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return res.status(400).json({ error: "Page size must be between 1 and 100." });
  }
  if (teamId !== null && (!Number.isInteger(teamId) || teamId < 1 || teamId > 4)) {
    return res.status(400).json({ error: "Choose one of the available teams." });
  }
  if (!isValidText(search, 0, 100)) {
    return res.status(400).json({ error: "Search text must be 100 characters or fewer." });
  }
  req.validatedDashboardQuery = { page, limit, teamId, search };
  return next();
}

module.exports = { validateSubmission, validateTeamName, validateDashboardQuery };
