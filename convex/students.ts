import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

export const registerStudent = mutation({
  args: {
    fullName: v.string(),
    lrn: v.string(),
    grade: v.string(),
    section: v.string(),
    studentContactNumber: v.optional(v.string()),
    guardianContactNumber: v.optional(v.string()),
    photoStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    // Check if LRN already exists
    const existingStudent = await ctx.db
      .query("students")
      .withIndex("by_qr_code", (q) => q.eq("qrCode", args.lrn))
      .first();

    if (existingStudent) {
      throw new Error("A student with this LRN already exists");
    }

    // Get photo URL if storage ID is provided
    let photoUrl: string | undefined;
    if (args.photoStorageId) {
      const url = await ctx.storage.getUrl(args.photoStorageId);
      photoUrl = url || undefined;
    }

    const studentId = await ctx.db.insert("students", {
      fullName: args.fullName,
      qrCode: args.lrn, // Use LRN as QR code for now
      grade: args.grade,
      section: args.section,
      photoUrl: photoUrl,
    });

    return studentId;
  },
});

export const getStudent = query({
  args: { studentId: v.id("students") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.studentId);
  },
});

export const getAllStudents = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("students").collect();
  },
});
