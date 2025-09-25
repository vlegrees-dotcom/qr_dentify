import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { ConvexError } from "convex/values";

// Hash password (simple implementation - in production use bcrypt)
function hashPassword(password: string): string {
  // Simple hash for demo - use proper bcrypt in production
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return hash.toString();
}

// Generate session token
function generateSessionToken(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Create adviser account (admin only - for initial setup)
export const createAdviser = mutation({
  args: {
    fullName: v.string(),
    username: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    // Check if username already exists
    const existing = await ctx.db
      .query("advisers")
      .withIndex("by_username", (q) => q.eq("username", args.username))
      .first();

    if (existing) {
      throw new ConvexError("Username already exists");
    }

    const passwordHash = hashPassword(args.password);

    const adviserId = await ctx.db.insert("advisers", {
      fullName: args.fullName,
      username: args.username,
      passwordHash,
      isActive: true,
    });

    return adviserId;
  },
});

// Adviser login
export const login = mutation({
  args: {
    username: v.string(),
    password: v.string(),
    deviceId: v.string(),
  },
  handler: async (ctx, args) => {
    // Find adviser by username
    const adviser = await ctx.db
      .query("advisers")
      .withIndex("by_username", (q) => q.eq("username", args.username))
      .first();

    if (!adviser || !adviser.isActive) {
      throw new ConvexError("Invalid username or password");
    }

    // Verify password
    const passwordHash = hashPassword(args.password);
    if (adviser.passwordHash !== passwordHash) {
      throw new ConvexError("Invalid username or password");
    }

    // Deactivate any existing sessions for this device
    const existingSessions = await ctx.db
      .query("adviserSessions")
      .withIndex("by_device_id", (q) => q.eq("deviceId", args.deviceId))
      .collect();

    for (const session of existingSessions) {
      await ctx.db.patch(session._id, { isActive: false });
    }

    // Create new session
    const sessionToken = generateSessionToken();
    const now = Date.now();

    await ctx.db.insert("adviserSessions", {
      adviserId: adviser._id,
      sessionToken,
      deviceId: args.deviceId,
      createdAt: now,
      lastActiveAt: now,
      isActive: true,
    });

    return {
      sessionToken,
      adviser: {
        _id: adviser._id,
        fullName: adviser.fullName,
        username: adviser.username,
      },
    };
  },
});

// Verify session and get adviser info
export const verifySession = mutation({
  args: {
    sessionToken: v.string(),
    deviceId: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("adviserSessions")
      .withIndex("by_session_token", (q) => q.eq("sessionToken", args.sessionToken))
      .first();

    if (!session || !session.isActive || session.deviceId !== args.deviceId) {
      return null;
    }

    // Check if session is expired (24 hours)
    const now = Date.now();
    const sessionAge = now - session.lastActiveAt;
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours

    if (sessionAge > maxAge) {
      await ctx.db.patch(session._id, { isActive: false });
      return null;
    }

    // Update last active time
    await ctx.db.patch(session._id, { lastActiveAt: now });

    // Get adviser info
    const adviser = await ctx.db.get(session.adviserId);
    if (!adviser || !adviser.isActive) {
      return null;
    }

    return {
      adviser: {
        _id: adviser._id,
        fullName: adviser.fullName,
        username: adviser.username,
      },
    };
  },
});

// Logout
export const logout = mutation({
  args: {
    sessionToken: v.string(),
    deviceId: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("adviserSessions")
      .withIndex("by_session_token", (q) => q.eq("sessionToken", args.sessionToken))
      .first();

    if (session && session.deviceId === args.deviceId) {
      await ctx.db.patch(session._id, { isActive: false });
    }

    return { success: true };
  },
});

// List all advisers (for admin)
export const listAdvisers = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("advisers")
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();
  },
});
