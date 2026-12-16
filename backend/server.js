import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { fileURLToPath } from "node:url";
import express from "express";
import dotenv from "dotenv";
import { auth } from "./auth.js";
import { jobs } from "./jobs.js";
import { User, Job } from "./models.js";
import mongoose from "mongoose";
import { setTimeout as delay } from "node:timers/promises";

dotenv.config({ path: new URL("./.env", import.meta.url), quiet: true });
const port = process.env.PORT || 5000;

export const app = express();

const production = process.env.NODE_ENV === "production";
const origin = process.env.CLIENT_URL || (production ? "" : "http://localhost:5173");
if (origin && (!/^https?:\/\//.test(origin) || !URL.canParse(origin) || new URL(origin).origin !== origin)) {
  console.error("CLIENT_URL must be a single HTTP(S) origin without a trailing slash.");
  process.exit(1);
}
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
app.use(helmet({ strictTransportSecurity: production, contentSecurityPolicy: production ? undefined : false }));
if (origin) app.use("/api", cors({ origin, credentials: true, allowedHeaders: ["Content-Type", "X-JobTrack"] }));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (!["GET", "HEAD"].includes(req.method) && req.get("X-JobTrack") !== "1") {
    return res.status(403).json({ message: "Request missing JobTrack header." });
  }
  next();
});
app.use(express.json({ limit: "32kb" }));
const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, skipSuccessfulRequests: true,
  standardHeaders: "draft-7", legacyHeaders: false,
  message: { message: "Too many attempts. Try again in 15 minutes." }
});
app.use(["/api/auth/login", "/api/auth/register"], authLimit);
app.use("/api/auth", auth);
app.get("/api/health", async (_req, res) => {
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ ok: false });
  try {
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 4000 });
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});
app.use("/api/jobs", jobs);
app.use("/api", (req, res) => res.status(404).json({ message: "Unknown endpoint." }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === 11000) return res.status(409).json({ message: "Email already registered. Try logging in." });
  if (error.status === 413) return res.status(413).json({ message: "Request too large." });
  if (error.status === 400 || error.name === "ValidationError") {
    return res.status(400).json({ message: "Check your input and try again." });
  }
  res.status(503).json({ message: "Service unavailable. Please try again." });
});

if (production || process.env.LOCAL_DEMO === "1") {
  const dist = fileURLToPath(new URL("../frontend/dist/", import.meta.url));
  app.use(express.static(dist));
  app.get("/{*path}", (_req, res, next) => res.sendFile("index.html", { root: dist }, next));
}

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to JobTrack Backend API!"
  });
});

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("Set JWT_SECRET to at least 32 random characters in backend/.env.");
  process.exit(1);
}
if (!process.env.MONGO_URI) {
  console.error("Missing MONGO_URI. Check backend/.env.");
  process.exit(1);
}

try {
  const uri = process.env.MONGO_URI;
  const options = new URL(uri).pathname.length <= 1 ? { dbName: "jobtrack" } : {};
  for (let attempt = 1; ; attempt++) {
    try {
      await mongoose.connect(uri, options);
      await mongoose.connection.db.admin().ping();
      break;
    } catch (error) {
      const transient = ["MongoNetworkError", "MongoNetworkTimeoutError",
        "MongoServerSelectionError", "MongooseServerSelectionError"].includes(error.name);
      if (!transient || attempt >= 4) throw error;
      await mongoose.disconnect();
      console.warn(`MongoDB unavailable. Retrying startup (${attempt + 1}/4).`);
      await delay(2000 * attempt);
    }
  }
  await Promise.all([User.init(), Job.init()]);
  console.log("MongoDB connected successfully (ping verified)");
} catch (error) {
  // Driver messages can contain connection details. Only log a safe diagnosis.
  const servers = Array.from(error.reason?.servers?.values() ?? []);
  const errors = [error, ...servers.map(s => s.error)];
  let diagnosis = "Check the Atlas cluster status and network access.";
  for (const err of errors) {
    if (err?.code === 18 || /bad auth|authentication failed/i.test(err?.message)) {
      diagnosis = "Authentication failed. Check the database user and encoded password.";
      break;
    }
    if (/tls|ssl|certificate/i.test(err?.message)) {
      diagnosis = error.reason?.type === "ReplicaSetNoPrimary" && servers.some(s => s.type === "RSSecondary")
        ? "A secondary is reachable, but no primary is available. TLS failed on another host. Check Atlas network access and outbound IP changes."
        : "TLS handshake failed. Check the Atlas IP access list and network TLS settings.";
    } else if (err?.name === "MongoParseError") {
      diagnosis = "Invalid MONGO_URI format.";
    } else if (/ENOTFOUND|EAI_AGAIN|querySrv/i.test(err?.message)) {
      diagnosis = "DNS lookup failed. Check the cluster hostname and DNS service.";
    }
  }
  console.error("MongoDB connection failed.", diagnosis);
  process.exit(1);
}

const server = app.listen(port, process.env.BIND_HOST, () => {
  console.log(`Server running on port ${port}`);
});

function shutdown() {
  server.close(async () => {
    await mongoose.disconnect();
    app.emit("shutdown");
    process.exitCode = 0;
  });
  const deadline = setTimeout(() => process.exit(1), 10000);
  deadline.unref();
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
