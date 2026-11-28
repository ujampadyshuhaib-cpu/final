const express = require("express");
const adminController = require("../controllers/adminController");
const { requireAdmin } = require("../middleware/authMiddleware");
const { validateTeamName, validateDashboardQuery } = require("../middleware/validationMiddleware");

const router = express.Router();
router.use(requireAdmin);
router.get("/dashboard", validateDashboardQuery, adminController.getDashboard);
router.patch("/teams/:id", validateTeamName, adminController.updateTeam);

module.exports = router;
