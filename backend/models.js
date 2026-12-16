import mongoose from "mongoose";

const { Schema, model } = mongoose;
export const statuses = ["Saved", "Applied", "Assessment", "Interview", "Offer Received", "Rejected", "Interviewing", "Offered"];

export const User = model("User", new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  sessionVersion: { type: Number, default: 0 }
}, { timestamps: true }));

// Calendar dates stay in ISO date-only format across client time zones.
export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}

const jobSchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  company: { type: String, required: true, maxlength: 120 },
  role: { type: String, required: true, maxlength: 120 },
  applicationDate: { type: String, required: true, validate: validDate },
  salary: { type: String, maxlength: 80, default: "" },
  location: { type: String, maxlength: 120, default: "" },
  status: { type: String, enum: statuses, default: "Applied", required: true },
  employmentType: { type: String, trim: true, maxlength: 60, default: "" },
  description: { type: String, trim: true, maxlength: 6000, default: "" },
  postingUrl: { type: String, trim: true, maxlength: 2048, default: "" },
  interviewDate: { type: String, default: "", validate: value => !value || validDate(value) },
  notes: { type: String, maxlength: 3000, default: "" }
}, { timestamps: true });
jobSchema.index({ owner: 1, applicationDate: -1, createdAt: -1 });
export const Job = model("Job", jobSchema);
