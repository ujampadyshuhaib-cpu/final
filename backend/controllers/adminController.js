const pool = require("../database/db");
const { escapeLikePattern } = require("../utils/helpers");

async function getDashboard(req, res, next) {
  const { page, limit, teamId, search } = req.validatedDashboardQuery;
  try {
    const teamResult = await pool.query(
      `SELECT teams.id, teams.name, COUNT(submissions.id)::INTEGER AS "supporterCount"
       FROM teams
       LEFT JOIN submissions ON submissions.team_id = teams.id
       GROUP BY teams.id, teams.name
       ORDER BY teams.id`,
    );
    const conditions = [];
    const values = [];
    if (teamId !== null) {
      values.push(teamId);
      conditions.push(`submissions.team_id = $${values.length}`);
    }
    if (search) {
      values.push(`%${escapeLikePattern(search)}%`);
      conditions.push(`submissions.student_name ILIKE $${values.length} ESCAPE '\\'`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const countResult = await pool.query(
      `SELECT COUNT(*)::INTEGER AS count FROM submissions ${where}`,
      values,
    );
    const totalItems = Number(countResult.rows[0].count);
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const actualPage = Math.min(page, totalPages);
    const offset = (actualPage - 1) * limit;
    const pageValues = [...values, limit, offset];
    const submissionsResult = await pool.query(
      `SELECT submissions.id,
              submissions.student_name AS name,
              submissions.class_name AS "className",
              submissions.submitted_at AS "submittedAt",
              teams.id AS "teamId",
              teams.name AS "teamName"
       FROM submissions
       JOIN teams ON teams.id = submissions.team_id
       ${where}
       ORDER BY submissions.submitted_at DESC, submissions.id DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      pageValues,
    );
    const totalParticipants = teamResult.rows.reduce(
      (total, team) => total + Number(team.supporterCount),
      0,
    );
    return res.json({
      totalParticipants,
      teams: teamResult.rows,
      submissions: submissionsResult.rows,
      pagination: { page: actualPage, limit, totalItems, totalPages },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateTeam(req, res, next) {
  const { id, name } = req.validatedTeam;
  try {
    const result = await pool.query(
      `UPDATE teams
       SET name = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, name`,
      [name, id],
    );
    if (!result.rowCount) return res.status(404).json({ error: "Team not found." });
    return res.json({ team: result.rows[0] });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getDashboard, updateTeam };
