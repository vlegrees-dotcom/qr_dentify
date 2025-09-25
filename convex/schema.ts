import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  students: defineTable({
    fullName: v.string(),
    grade: v.string(),
    section: v.string(),
    photoUrl: v.optional(v.string()),
    qrCode: v.string(),
    gender: v.optional(v.string()), // Added to support existing data
  }).index("by_qr_code", ["qrCode"]),

  attendance: defineTable({
    studentId: v.id("students"),
    date: v.string(), // YYYY-MM-DD format
    timeIn: v.optional(v.number()),
    timeOut: v.optional(v.number()),
    status: v.optional(v.union(v.literal("P"), v.literal("L"), v.literal("A"))), // P=Present, L=Late, A=Absent
    isLate: v.optional(v.boolean()), // Legacy field for backward compatibility
    adviserId: v.id("advisers"), // Track which adviser recorded this
    archived: v.optional(v.boolean()), // Mark records as archived
    archivedAt: v.optional(v.number()), // Timestamp when archived
  }).index("by_student_and_date", ["studentId", "date"])
    .index("by_date", ["date"])
    .index("by_adviser", ["adviserId"]),

  advisers: defineTable({
    fullName: v.string(),
    username: v.string(),
    passwordHash: v.string(),
    isActive: v.boolean(),
  }).index("by_username", ["username"]),

  adviserSessions: defineTable({
    adviserId: v.id("advisers"),
    sessionToken: v.string(),
    deviceId: v.string(), // Browser fingerprint or device identifier
    createdAt: v.number(),
    lastActiveAt: v.number(),
    isActive: v.boolean(),
  }).index("by_session_token", ["sessionToken"])
    .index("by_device_id", ["deviceId"])
    .index("by_adviser", ["adviserId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
