const express = require("express");
const participantController = require("../controllers/participantController");
const { validateSubmission } = require("../middleware/validationMiddleware");

const router = express.Router();
router.get("/teams", participantController.listTeams);
router.post("/submissions", validateSubmission, participantController.createSubmission);

module.exports = router;
