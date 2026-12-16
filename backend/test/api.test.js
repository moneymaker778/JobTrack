import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { User, Job } from "../models.js";

dotenv.config({ quiet: true });
const base = "http://127.0.0.1:" + (process.env.PORT || 5000) + "/api";

async function request(path, method, body, cookie, expected, header = true) {
  const response = await fetch(base + path, {
    method, headers: {
      "Content-Type": "application/json",
      ...(header && { "X-JobTrack": "1" }),
      ...(cookie && { Cookie: cookie })
    },
    body: body && JSON.stringify(body)
  });
  assert.equal(response.status, expected, method + " " + path + " returned " + response.status);
  const session = response.headers.get("set-cookie");
  if (session) assert.ok(/HttpOnly/i.test(session) && /SameSite=Strict/i.test(session));
  return { cookie: session?.split(";")[0], data: expected === 204 ? null : await response.json() };
}

test("MongoDB authentication, ownership, persistence and CRUD", async t => {
  const uri = process.env.MONGO_URI;
  try {
    await mongoose.connect(uri, new URL(uri).pathname.length <= 1 ? { dbName: "jobtrack" } : {});
  } catch {
    throw new Error("Atlas unavailable. Check backend/.env and the Atlas access list.");
  }
  const account = () => ({ name: "Integration", email: randomUUID() + "@example.invalid", password: randomUUID() });
  const a = account(), b = account();
  const emails = [a.email, b.email];
  t.after(async () => {
    try {
      const ids = await User.find({ email: { $in: emails } }).distinct("_id");
      await Job.deleteMany({ owner: { $in: ids } });
      await User.deleteMany({ _id: { $in: ids } });
      assert.equal(await User.countDocuments({ email: { $in: emails } }), 0);
    } finally {
      await mongoose.disconnect();
    }
  });
  assert.equal((await mongoose.connection.db.admin().ping()).ok, 1);
  await request("/health", "GET", null, null, 200);
  await request("/jobs", "GET", null, null, 401);
  await request("/auth/register", "POST", { ...a, email: "bad" }, null, 400);
  await request("/auth/register", "POST", { ...a, password: "onlyletters" }, null, 400);
  await request("/auth/login", "POST", { ...a, email: { $ne: null } }, null, 400);
  await request("/auth/register", "POST", a, null, 403, false);
  await request("/auth/register", "POST", { ...a, password: "short" }, null, 400);
  const first = await request("/auth/register", "POST", a, null, 201);
  assert.ok(!("passwordHash" in first.data));
  const stored = await User.findById(first.data.id).select("+passwordHash");
  assert.ok(stored.passwordHash.startsWith("$2"));
  assert.ok(await bcrypt.compare(a.password, stored.passwordHash));
  const expired = jwt.sign({ version: 0 }, process.env.JWT_SECRET, {
    subject: first.data.id, issuer: "jobtrack", expiresIn: -1
  });
  await request("/auth/me", "GET", null, "jobtrack=" + expired, 401);
  await request("/auth/register", "POST", { ...a, email: a.email.toUpperCase() }, null, 409);
  await request("/auth/login", "POST", { ...a, password: randomUUID() }, null, 401);
  const { cookie } = await request("/auth/login", "POST", { ...a, remember: true }, null, 200);
  await request("/auth/me", "GET", null, cookie + "x", 401);
  await request("/auth/me", "GET", null, cookie, 200);
  const other = (await request("/auth/register", "POST", b, null, 201)).cookie;
  const job = { company: "Integration", role: "Developer", applicationDate: "2026-07-01",
    employmentType: "Internship", interviewDate: "2026-08-01", postingUrl: "https://example.org/jobs", description: "Build tools", salary: "12 LPA", location: "Delhi", notes: "Round one" };
  for (const invalid of [{ postingUrl: "javascript:void(0)" }, { interviewDate: "2026-02-30" }, { status: "Unknown" }, { owner: first.data.id }, { applicationDate: "2026-02-30" }, { company: " " }]) {
    await request("/jobs", "POST", { ...job, ...invalid }, cookie, 400);
  }
  const created = (await request("/jobs", "POST", job, cookie, 201)).data;
  const path = "/jobs/" + created._id;
  assert.equal(created.status, "Applied");
  assert.equal((await request("/jobs", "GET", null, other, 200)).data.length, 0);
  for (const method of ["GET", "PATCH", "PUT", "DELETE"]) {
    await request(path, method, ["PATCH", "PUT"].includes(method) ? { company: "Other" } : null, other, 404);
  }
  await request(path, "PATCH", { owner: first.data.id }, cookie, 400);
  const updated = await request(path, "PUT", { ...job, company: "Updated" }, cookie, 200);
  assert.equal(updated.data.company, "Updated");
  job.company = "Updated";
  for (const status of ["Saved", "Assessment", "Interview", "Offer Received", "Interviewing", "Rejected", "Offered"]) {
    await request(path, "PATCH", { status }, cookie, 200);
  }
  await request("/auth/logout", "POST", null, cookie, 204);
  await request("/jobs", "GET", null, cookie, 401);
  await request("/auth/me", "GET", null, first.cookie, 401);
  const fresh = (await request("/auth/login", "POST", a, null, 200)).cookie;
  const saved = (await request(path, "GET", null, fresh, 200)).data;
  for (const [key, value] of Object.entries(job)) assert.equal(saved[key], value);
  assert.equal(saved.status, "Offered");
  assert.equal((await Job.findById(created._id)).status, "Offered");
  assert.equal((await request("/jobs", "GET", null, fresh, 200)).data.length, 1);
  await request(path, "DELETE", null, fresh, 204);
  await request(path, "GET", null, fresh, 404);
  assert.equal(await Job.exists({ _id: created._id }), null);
  if (process.env.NODE_ENV === "test") {
    const headers = (await fetch(base + "/health", { headers: { Origin: "https://untrusted.invalid" } })).headers;
    assert.equal(headers.get("x-content-type-options"), "nosniff");
    assert.equal(headers.get("access-control-allow-origin"), process.env.CLIENT_URL);
    let status;
    for (let i = 0; i < 21 && status !== 429; i++) {
      status = (await fetch(base + "/auth/login", { method: "POST", headers: { "X-JobTrack": "1" } })).status;
    }
    assert.equal(status, 429);
  }
});
