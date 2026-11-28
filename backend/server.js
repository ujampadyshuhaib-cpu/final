require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit").rateLimit;
const pool = require("./database/db");
const participantRoutes = require("./routes/participantRoutes");
const adminRoutes = require("./routes/adminRoutes");
const authRoutes = require("./routes/authRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorMiddleware");

const app = express();
const allowedOrigins = (process.env.FRONTEND_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

function assertRuntimeConfig() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL must be configured.");
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes.");
  }
  if (allowedOrigins.length === 0) throw new Error("Configure at least one FRONTEND_ORIGINS value.");
}

app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY === "true" ? 1 : false);
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, "");
    return callback(null, allowedOrigins.includes(normalized));
  },
  methods: ["GET", "POST", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 600,
}));
app.use(express.json({ limit: "16kb", strict: true }));
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." },
}));

app.get("/api/health", async (req, res, next) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("Health check could not reach PostgreSQL:", error.message);
    res.status(503).json({ status: "unavailable", database: "unavailable" });
  }
});
app.use("/api", participantRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  assertRuntimeConfig();
  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, () => {
    console.log(`Cricket game API listening on port ${port}`);
  });

  function shutdown(signal) {
    console.log(`${signal} received; closing API server.`);
    server.close(async (error) => {
      try {
        await pool.end();
      } catch (poolError) {
        console.error("Error closing database pool:", poolError.message);
        process.exitCode = 1;
      }
      if (error) {
        console.error("Error closing API server:", error.message);
        process.exitCode = 1;
      }
    });
  }
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

module.exports = { app, assertRuntimeConfig };
