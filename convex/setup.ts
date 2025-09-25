import { mutation } from "./_generated/server";
import { v } from "convex/values";

// Setup function to create initial adviser account
export const createInitialAdviser = mutation({
  args: {
    fullName: v.string(),
    username: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    // Check if any advisers exist
    const existingAdvisers = await ctx.db.query("advisers").collect();
    
    if (existingAdvisers.length > 0) {
      throw new Error("Advisers already exist. Use the regular createAdviser function.");
    }

    // Hash password (simple implementation - in production use bcrypt)
    function hashPassword(password: string): string {
      let hash = 0;
      for (let i = 0; i < password.length; i++) {
        const char = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
      }
      return hash.toString();
    }

    const passwordHash = hashPassword(args.password);

    const adviserId = await ctx.db.insert("advisers", {
      fullName: args.fullName,
      username: args.username,
      passwordHash,
      isActive: true,
    });

    return {
      adviserId,
      message: "Initial adviser account created successfully",
    };
  },
});
