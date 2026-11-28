const express = require("express");
const rateLimit = require("express-rate-limit").rateLimit;
const authController = require("../controllers/authController");
const { requireAdmin } = require("../middleware/authMiddleware");

const router = express.Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Please try again in 15 minutes." },
});

router.post("/login", loginLimiter, authController.login);
router.get("/me", requireAdmin, authController.me);
router.post("/logout", requireAdmin, authController.logout);

module.exports = router;
