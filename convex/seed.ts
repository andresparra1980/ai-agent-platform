/**
 * T040: Seed Script for Multi-Organization Test Data
 *
 * Creates test organizations, users, and agents for validating multi-tenant isolation.
 * Use this to test cross-org access prevention and ensure data is properly isolated.
 *
 * Usage:
 * npx convex run seed:createTestOrganizations
 * npx convex run seed:createOrganizationWithAgents '{"orgName": "Acme Corp"}'
 * npx convex run seed:cleanupTestData
 */

import { mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * Creates two test organizations with different IDs for multi-tenant testing.
 * Org A and Org B will have completely isolated data.
 */
export const createTestOrganizations = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    // Create Organization A
    const orgA = await ctx.db.insert("organizations", {
      organizationId: "org_test_alpha_001",
      name: "Alpha Test Organization",
      createdAt: now,
      settings: {
        retentionDays: 90,
        defaultLanguage: "en",
      },
    });

    // Create Organization B
    const orgB = await ctx.db.insert("organizations", {
      organizationId: "org_test_beta_002",
      name: "Beta Test Organization",
      createdAt: now,
      settings: {
        retentionDays: 90,
        defaultLanguage: "es",
      },
    });

    // Create test users for each org
    const userA = await ctx.db.insert("users", {
      userId: "user_alpha_001",
      organizationId: "org_test_alpha_001",
      email: "admin@alpha-test.com",
      name: "Alpha Admin",
      role: "admin",
      createdAt: now,
      lastLoginAt: now,
    });

    const userB = await ctx.db.insert("users", {
      userId: "user_beta_001",
      organizationId: "org_test_beta_002",
      email: "admin@beta-test.com",
      name: "Beta Admin",
      role: "admin",
      createdAt: now,
      lastLoginAt: now,
    });

    console.log("✅ Created test organizations:");
    console.log("  - Org A:", "org_test_alpha_001");
    console.log("  - Org B:", "org_test_beta_002");

    return {
      organizationA: {
        id: "org_test_alpha_001",
        name: "Alpha Test Organization",
        userId: "user_alpha_001",
      },
      organizationB: {
        id: "org_test_beta_002",
        name: "Beta Test Organization",
        userId: "user_beta_001",
      },
    };
  },
});

/**
 * Creates an organization with sample agents and configurations.
 * Useful for testing agent-specific multi-tenant isolation.
 */
export const createOrganizationWithAgents = mutation({
  args: {
    orgName: v.string(),
    agentCount: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const agentCount = args.agentCount || 2;

    // Generate unique org ID
    const orgId = `org_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

    // Create organization
    await ctx.db.insert("organizations", {
      organizationId: orgId,
      name: args.orgName,
      createdAt: now,
      settings: {
        retentionDays: 90,
        defaultLanguage: "en",
      },
    });

    // Create test user
    const userId = `user_${orgId}`;
    await ctx.db.insert("users", {
      userId,
      organizationId: orgId,
      email: `admin@${orgId}.test.com`,
      name: `${args.orgName} Admin`,
      role: "admin",
      createdAt: now,
      lastLoginAt: now,
    });

    // Create sample agents
    const agents = [];
    for (let i = 0; i < agentCount; i++) {
      const agentId = `agent_${orgId}_${i + 1}`;

      // Create agent config first
      await ctx.db.insert("agentConfigs", {
        organizationId: orgId,
        agentId,
        version: 1,
        createdAt: now,
        createdBy: userId,
        config: {
          language: i % 2 === 0 ? "en" : "es",
          personality: {
            tone: i % 2 === 0 ? "formal" : "casual",
            verbosity: "concise",
          },
          systemPrompt: `You are a helpful ${
            i % 2 === 0 ? "support" : "sales"
          } agent for ${args.orgName}.`,
          rules: [
            {
              type: "business_hours",
              value: "9am-5pm EST",
              enabled: true,
            },
          ],
          responseTemplates: {
            greeting: "Hello! How can I help you today?",
            fallback: "I'm sorry, I don't understand. Can you rephrase that?",
          },
          allowedActions: ["answer_questions"],
          model: {
            modelName: "anthropic/claude-3-sonnet-20240229",
            temperature: 0.7,
            maxTokens: 1024,
          },
          memory: {
            contextWindowSize: 10,
            summarization: false,
          },
        },
      });

      // Create agent
      await ctx.db.insert("agents", {
        organizationId: orgId,
        agentId,
        name: `${args.orgName} Agent ${i + 1}`,
        description: `Test agent ${i + 1} for ${args.orgName}`,
        type: i % 2 === 0 ? "support" : "sales",
        status: "draft",
        createdBy: userId,
        createdAt: now,
        updatedAt: now,
        currentConfigVersion: 1,
        channels: [],
        metrics: {
          totalConversations: 0,
          avgResponseTime: 0,
        },
      });

      agents.push(agentId);
    }

    console.log(`✅ Created organization: ${orgId}`);
    console.log(`   - ${agentCount} agents created`);

    return {
      organizationId: orgId,
      name: args.orgName,
      userId,
      agents,
    };
  },
});

/**
 * Creates a conversation for testing cross-org conversation isolation.
 * Requires an existing agent.
 */
export const createTestConversation = mutation({
  args: {
    organizationId: v.string(),
    agentId: v.string(),
    customerId: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const conversationId = `conv_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    // Get agent to verify it exists and get config version
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q
          .eq("organizationId", args.organizationId)
          .eq("agentId", args.agentId)
      )
      .first();

    if (!agent) {
      throw new Error(
        `Agent ${args.agentId} not found in org ${args.organizationId}`
      );
    }

    // Create conversation
    await ctx.db.insert("conversations", {
      organizationId: args.organizationId,
      conversationId,
      agentId: args.agentId,
      customerId: args.customerId,
      channelType: "telegram",
      channelMetadata: {
        username: `test_user_${args.customerId}`,
      },
      status: "active",
      configVersion: agent.currentConfigVersion,
      startedAt: now,
      lastMessageAt: now,
      messageCount: 1,
      avgResponseTime: 0,
    });

    // Create initial user message
    const messageId = `msg_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    await ctx.db.insert("messages", {
      organizationId: args.organizationId,
      conversationId,
      messageId,
      sender: "user",
      content: "Hello! This is a test message.",
      timestamp: now,
    });

    console.log(`✅ Created test conversation: ${conversationId}`);

    return {
      conversationId,
      messageId,
    };
  },
});

/**
 * Cleans up all test data (organizations starting with "org_test_").
 * WARNING: This will delete all test organizations and their related data.
 */
export const cleanupTestData = mutation({
  args: {},
  handler: async (ctx) => {
    // Find all test organizations
    const testOrgs = await ctx.db
      .query("organizations")
      .collect()
      .then((orgs) =>
        orgs.filter(
          (org) =>
            org.organizationId.startsWith("org_test_") ||
            org.organizationId.startsWith("org_2025")
        )
      );

    let deletedCount = {
      organizations: 0,
      users: 0,
      agents: 0,
      agentConfigs: 0,
      conversations: 0,
      messages: 0,
    };

    for (const org of testOrgs) {
      const orgId = org.organizationId;

      // Delete messages
      const messages = await ctx.db
        .query("messages")
        .filter((q) => q.eq(q.field("organizationId"), orgId))
        .collect();
      for (const msg of messages) {
        await ctx.db.delete(msg._id);
        deletedCount.messages++;
      }

      // Delete conversations
      const conversations = await ctx.db
        .query("conversations")
        .withIndex("by_organization_agent")
        .filter((q) => q.eq(q.field("organizationId"), orgId))
        .collect();
      for (const conv of conversations) {
        await ctx.db.delete(conv._id);
        deletedCount.conversations++;
      }

      // Delete agent configs
      const configs = await ctx.db
        .query("agentConfigs")
        .withIndex("by_agent")
        .filter((q) => q.eq(q.field("organizationId"), orgId))
        .collect();
      for (const config of configs) {
        await ctx.db.delete(config._id);
        deletedCount.agentConfigs++;
      }

      // Delete agents
      const agents = await ctx.db
        .query("agents")
        .withIndex("by_organization", (q) => q.eq("organizationId", orgId))
        .collect();
      for (const agent of agents) {
        await ctx.db.delete(agent._id);
        deletedCount.agents++;
      }

      // Delete users
      const users = await ctx.db
        .query("users")
        .withIndex("by_organization", (q) => q.eq("organizationId", orgId))
        .collect();
      for (const user of users) {
        await ctx.db.delete(user._id);
        deletedCount.users++;
      }

      // Delete organization
      await ctx.db.delete(org._id);
      deletedCount.organizations++;
    }

    console.log("✅ Cleaned up test data:");
    console.log(JSON.stringify(deletedCount, null, 2));

    return {
      message: "Test data cleaned up successfully",
      deleted: deletedCount,
    };
  },
});

/**
 * Lists all test organizations (useful for debugging).
 */
export const listTestOrganizations = mutation({
  args: {},
  handler: async (ctx) => {
    const testOrgs = await ctx.db
      .query("organizations")
      .collect()
      .then((orgs) =>
        orgs.filter(
          (org) =>
            org.organizationId.startsWith("org_test_") ||
            org.organizationId.startsWith("org_2025")
        )
      );

    const result = [];

    for (const org of testOrgs) {
      const agentCount = await ctx.db
        .query("agents")
        .withIndex("by_organization", (q) =>
          q.eq("organizationId", org.organizationId)
        )
        .collect()
        .then((agents) => agents.length);

      const conversationCount = await ctx.db
        .query("conversations")
        .filter((q) => q.eq(q.field("organizationId"), org.organizationId))
        .collect()
        .then((convs) => convs.length);

      result.push({
        organizationId: org.organizationId,
        name: org.name,
        agentCount,
        conversationCount,
      });
    }

    console.log("Test organizations:");
    console.log(JSON.stringify(result, null, 2));

    return result;
  },
});
