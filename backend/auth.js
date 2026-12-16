import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Router } from "express";
import { User } from "./models.js";

export const auth = Router();
const cookie = {
  path: "/api", httpOnly: true, sameSite: "strict",
  secure: process.env.NODE_ENV === "production"
};
const profile = user => ({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt });
const unauthorized = res => res.status(401).json({ message: "Please sign in again." });

export async function authenticate(req, res, next) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)jobtrack=([^;]+)/)?.[1];
  if (!token) return unauthorized(res);
  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"], issuer: "jobtrack"
    });
  } catch {
    return unauthorized(res);
  }
  if (!/^[a-f0-9]{24}$/.test(claims.sub) || !Number.isInteger(claims.version)) return unauthorized(res);
  req.user = await User.findOne({ _id: claims.sub, sessionVersion: claims.version });
  if (!req.user) return unauthorized(res);
  next();
}

function startSession(res, user, remember) {
  const seconds = remember ? 7 * 86400 : 8 * 3600;
  const token = jwt.sign({ version: user.sessionVersion }, process.env.JWT_SECRET, {
    subject: user.id, issuer: "jobtrack", algorithm: "HS256", expiresIn: seconds
  });
  res.cookie("jobtrack", token, remember ? { ...cookie, maxAge: seconds * 1000 } : cookie);
  res.json(profile(user));
}

function credentials(req, res, next) {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (typeof password !== "string" || password.trim().length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: "Use at least 8 characters and at most 72 bytes for your password." });
  }
  req.body.email = email.trim().toLowerCase();
  next();
}

auth.post("/register", credentials, async (req, res) => {
  const { name, email, password } = req.body;
  if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
    return res.status(400).json({ message: "Enter your name (up to 100 characters)." });
  }
  if (password.trim().length < 10 || !/\p{L}/u.test(password) || !/\d/.test(password)) {
    return res.status(400).json({ message: "Use at least 10 characters with letters and numbers." });
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });
  startSession(res.status(201), user, false);
});

const fallbackHash = bcrypt.hashSync("unused login comparison", 12);
auth.post("/login", credentials, async (req, res) => {
  const { email, password, remember } = req.body;
  const user = await User.findOne({ email }).select("+passwordHash");
  const matches = await bcrypt.compare(password, user?.passwordHash ?? fallbackHash);
  if (!user || !matches) {
    return res.status(401).json({ message: "Incorrect email or password." });
  }
  startSession(res, user, remember === true);
});

auth.get("/me", authenticate, (req, res) => res.json(profile(req.user)));
auth.post("/logout", authenticate, async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { sessionVersion: 1 } });
  res.clearCookie("jobtrack", cookie).sendStatus(204);
});
