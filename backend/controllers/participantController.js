const pool = require("../database/db");

async function listTeams(req, res, next) {
  try {
    const result = await pool.query("SELECT id, name FROM teams ORDER BY id");
    res.json({ teams: result.rows });
  } catch (error) {
    next(error);
  }
}

async function createSubmission(req, res, next) {
  const { name, className, teamId } = req.validatedSubmission;
  try {
    const result = await pool.query(
      `INSERT INTO submissions (student_name, class_name, team_id)
       SELECT $1, $2, teams.id
       FROM teams
       WHERE teams.id = $3
       RETURNING id`,
      [name, className, teamId],
    );
    if (!result.rowCount) {
      return res.status(400).json({ error: "The selected team is no longer available. Refresh and choose again." });
    }
    return res.status(201).json({ message: "Your prediction has been recorded." });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listTeams, createSubmission };
