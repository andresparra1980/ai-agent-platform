/**
 * Admin Functions
 *
 * DANGER: These functions are for development only.
 * Remove or protect before production.
 */

import { mutation } from "./_generated/server";

/**
 * DELETE ALL USERS AND ORGANIZATIONS
 * WARNING: This will delete all data!
 */
export const deleteAllUsersAndOrgs = mutation({
  args: {},
  handler: async (ctx) => {
    // Delete all users
    const users = await ctx.db.query("users").collect();
    for (const user of users) {
      await ctx.db.delete(user._id);
    }

    // Delete all organizations
    const orgs = await ctx.db.query("organizations").collect();
    for (const org of orgs) {
      await ctx.db.delete(org._id);
    }

    return {
      deletedUsers: users.length,
      deletedOrgs: orgs.length,
    };
  },
});

/**
 * DELETE ALL AGENTS AND CONFIGS
 * WARNING: This will delete all agent data!
 */
export const deleteAllAgents = mutation({
  args: {},
  handler: async (ctx) => {
    // Delete all agents
    const agents = await ctx.db.query("agents").collect();
    for (const agent of agents) {
      await ctx.db.delete(agent._id);
    }

    // Delete all agent configs
    const configs = await ctx.db.query("agentConfigs").collect();
    for (const config of configs) {
      await ctx.db.delete(config._id);
    }

    return {
      deletedAgents: agents.length,
      deletedConfigs: configs.length,
    };
  },
});

/**
 * RESET ENTIRE DATABASE
 * WARNING: This will delete ALL data!
 */
export const resetDatabase = mutation({
  args: {},
  handler: async (ctx) => {
    // Delete users
    const users = await ctx.db.query("users").collect();
    for (const user of users) {
      await ctx.db.delete(user._id);
    }

    // Delete organizations
    const orgs = await ctx.db.query("organizations").collect();
    for (const org of orgs) {
      await ctx.db.delete(org._id);
    }

    // Delete agents
    const agents = await ctx.db.query("agents").collect();
    for (const agent of agents) {
      await ctx.db.delete(agent._id);
    }

    // Delete agent configs
    const configs = await ctx.db.query("agentConfigs").collect();
    for (const config of configs) {
      await ctx.db.delete(config._id);
    }

    // Delete conversations
    const conversations = await ctx.db.query("conversations").collect();
    for (const conv of conversations) {
      await ctx.db.delete(conv._id);
    }

    // Delete messages
    const messages = await ctx.db.query("messages").collect();
    for (const msg of messages) {
      await ctx.db.delete(msg._id);
    }

    return {
      users: users.length,
      orgs: orgs.length,
      agents: agents.length,
      configs: configs.length,
      conversations: conversations.length,
      messages: messages.length,
    };
  },
});
