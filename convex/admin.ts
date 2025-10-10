/**
 * Admin Functions
 *
 * DANGER: These functions are for development only.
 * Remove or protect before production.
 */

import { mutation, query } from "./_generated/server";
import { requireAuth } from "./auth";

// ============================================================================
// ANALYTICS & STATS
// ============================================================================

/**
 * T078: Get organization-wide statistics
 * Returns aggregated metrics for the entire organization
 */
export const getOrganizationStats = query({
  args: {},
  handler: async (ctx) => {
    const { organizationId } = await requireAuth(ctx);

    // Get all agents for this organization
    const agents = await ctx.db
      .query("agents")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .collect();

    // Get all conversations for this organization
    const conversations = await ctx.db
      .query("conversations")
      .withIndex("by_organization_agent", (q) => q.eq("organizationId", organizationId))
      .collect();

    // Get all messages for this organization
    const messages = await ctx.db
      .query("messages")
      .filter((q) => q.eq(q.field("organizationId"), organizationId))
      .collect();

    // Calculate aggregate metrics
    const activeAgents = agents.filter(a => a.status === "active").length;
    const activeConversations = conversations.filter(c => c.status === "active").length;
    const closedConversations = conversations.filter(c => c.status === "closed").length;

    // Calculate average response times
    const agentMessages = messages.filter(m => m.sender === "agent" && m.agentMetadata);
    const avgResponseTime = agentMessages.length > 0
      ? agentMessages.reduce((sum, m) => sum + (m.agentMetadata?.latency || 0), 0) / agentMessages.length
      : 0;

    // Calculate total tokens used
    const totalPromptTokens = agentMessages.reduce((sum, m) => sum + (m.agentMetadata?.promptTokens || 0), 0);
    const totalCompletionTokens = agentMessages.reduce((sum, m) => sum + (m.agentMetadata?.completionTokens || 0), 0);

    // Group conversations by status
    const conversationsByStatus = {
      active: activeConversations,
      closed: closedConversations,
      archived: conversations.filter(c => c.status === "archived").length,
    };

    // Group agents by status
    const agentsByStatus = {
      active: activeAgents,
      draft: agents.filter(a => a.status === "draft").length,
      inactive: agents.filter(a => a.status === "inactive").length,
    };

    return {
      agents: {
        total: agents.length,
        byStatus: agentsByStatus,
      },
      conversations: {
        total: conversations.length,
        byStatus: conversationsByStatus,
      },
      messages: {
        total: messages.length,
        userMessages: messages.filter(m => m.sender === "user").length,
        agentMessages: agentMessages.length,
      },
      performance: {
        avgResponseTime: Math.round(avgResponseTime),
        totalPromptTokens,
        totalCompletionTokens,
        totalTokens: totalPromptTokens + totalCompletionTokens,
      },
    };
  },
});

// ============================================================================
// DANGER ZONE - ADMIN MUTATIONS
// ============================================================================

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
