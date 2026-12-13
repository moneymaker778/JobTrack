import { Router } from "express";
import mongoose from "mongoose";
import { authenticate } from "./auth.js";
import { Job, statuses, validDate } from "./models.js";

export const jobs = Router();
jobs.use(authenticate);

const limits = { company: 120, role: 120, applicationDate: 10, salary: 80, location: 120, notes: 3000, status: 20 };

function validate(req, res, next) {
  const fields = Object.entries(req.body ?? {});
  const reject = message => res.status(400).json({ message });
  if (!fields.length) return reject("Enter application details.");
  const data = {};
  for (const [key, value] of fields) {
    if (!Object.hasOwn(limits, key) || typeof value !== "string") return reject("Invalid application field.");
    if (value.trim().length > limits[key]) return reject("The " + key + " field is too long.");
    data[key] = value.trim();
  }
  for (const key of ["company", "role", "applicationDate"]) {
    if ((req.method === "POST" || key in data) && !data[key]) return reject("Company, role and date are required.");
  }
  if ("applicationDate" in data && !validDate(data.applicationDate)) return reject("Enter a valid application date.");
  if ("status" in data && !statuses.includes(data.status)) return reject("Choose a valid status.");
  req.changes = data;
  next();
}

jobs.get("/", async (req, res) => {
  res.json(await Job.find({ owner: req.user._id }).sort({ applicationDate: -1, createdAt: -1 }));
});
jobs.post("/", validate, async (req, res) => {
  res.status(201).json(await Job.create({ ...req.changes, owner: req.user._id }));
});

const missing = res => res.status(404).json({ message: "Application not found." });
jobs.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) return missing(res);
  req.scope = { _id: id, owner: req.user._id };
  next();
});
jobs.get("/:id", async (req, res) => {
  const job = await Job.findOne(req.scope);
  return job ? res.json(job) : missing(res);
});
jobs.patch("/:id", validate, async (req, res) => {
  const job = await Job.findOneAndUpdate(req.scope, { $set: req.changes }, {
    returnDocument: "after", runValidators: true
  });
  return job ? res.json(job) : missing(res);
});
jobs.delete("/:id", async (req, res) => {
  const job = await Job.findOneAndDelete(req.scope);
  return job ? res.sendStatus(204) : missing(res);
});
