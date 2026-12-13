import express from "express";
import dotenv from "dotenv";
import { auth } from "./auth.js";
import { jobs } from "./jobs.js";
import { User, Job } from "./models.js";
import mongoose from "mongoose";

dotenv.config({ quiet: true });
const port = process.env.PORT || 5000;

const app = express();

app.disable("x-powered-by");
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (!["GET", "HEAD"].includes(req.method) && req.get("X-JobTrack") !== "1") {
    return res.status(403).json({ message: "Request missing JobTrack header." });
  }
  next();
});
app.use(express.json({ limit: "32kb" }));
app.use("/api/auth", auth);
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
  await mongoose.connect(uri, new URL(uri).pathname.length <= 1 ? { dbName: "jobtrack" } : {});
  await mongoose.connection.db.admin().ping();
  await Promise.all([User.init(), Job.init()]);
  console.log("MongoDB connected successfully (ping verified)");
} catch (error) {
  // Driver messages can contain connection details. Only log a safe diagnosis.
  const errors = [error, ...Array.from(error.reason?.servers?.values() ?? [], s => s.error)];
  let diagnosis = "Check the Atlas cluster status and network access.";
  for (const err of errors) {
    if (err?.code === 18 || /bad auth|authentication failed/i.test(err?.message)) {
      diagnosis = "Authentication failed. Check the database user and encoded password.";
      break;
    }
    if (/tls|ssl|certificate/i.test(err?.message)) {
      diagnosis = "TLS handshake failed. Check the Atlas IP access list and network TLS settings.";
    } else if (err?.name === "MongoParseError") {
      diagnosis = "Invalid MONGO_URI format.";
    } else if (/ENOTFOUND|EAI_AGAIN|querySrv/i.test(err?.message)) {
      diagnosis = "DNS lookup failed. Check the cluster hostname and DNS service.";
    }
  }
  console.error("MongoDB connection failed.", diagnosis);
  process.exit(1);
}

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
