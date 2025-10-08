/**
 * User Management Functions
 *
 * Handles user onboarding and profile management.
 */

import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Get or create user on first sign-in
 * This is called automatically when a user signs in for the first time
 */
export const getOrCreateUser = mutation({
  args: {},
  handler: async (ctx) => {
    // Get Clerk identity
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("Not authenticated");
    }

    const clerkUserId = identity.subject;
    const email = identity.email || "";
    const name = identity.name || email.split("@")[0];

    // Check if user already exists
    let user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("clerkId"), clerkUserId))
      .first();

    if (!user) {
      // Check if there's a legacy user with this userId
      user = await ctx.db
        .query("users")
        .withIndex("by_user_id", (q) => q.eq("userId", clerkUserId))
        .first();
    }

    if (user) {
      // User exists, update last login
      await ctx.db.patch(user._id, {
        lastLoginAt: Date.now(),
      });
      return user;
    }

    // New user - create organization and user
    const organizationId = `org_${clerkUserId.substring(5, 25)}`;

    // Create organization
    await ctx.db.insert("organizations", {
      organizationId,
      name: `${name}'s Organization`,
      createdAt: Date.now(),
      settings: {
        retentionDays: 90,
      },
    });

    // Create user
    const userId = await ctx.db.insert("users", {
      clerkId: clerkUserId,
      userId: clerkUserId,
      organizationId,
      email,
      name,
      role: "admin", // First user is admin
      createdAt: Date.now(),
      lastLoginAt: Date.now(),
    });

    const newUser = await ctx.db.get(userId);
    return newUser;
  },
});

/**
 * Get current user profile
 */
export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      return null;
    }

    const clerkUserId = identity.subject;

    // Try to find by clerkId
    let user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("clerkId"), clerkUserId))
      .first();

    // Fallback to userId
    if (!user) {
      user = await ctx.db
        .query("users")
        .withIndex("by_user_id", (q) => q.eq("userId", clerkUserId))
        .first();
    }

    return user;
  },
});
