/**
 * Telegram Webhook HTTP Action
 *
 * T053: Receives incoming messages from Telegram Bot API
 * T055: Routes messages to appropriate agent
 *
 * Phase 5: User Story 2 - Telegram Integration
 */

import { httpRouter } from "convex/server";
import { httpAction, internalQuery } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { v } from "convex/values";
import { sendTelegramMessage } from "./lib/telegram_client";

const http = httpRouter();

/**
 * Telegram Update type (simplified - only includes fields we use)
 */
interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    from: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
    };
    chat: {
      id: number;
      type: string;
    };
    text?: string;
    date: number;
  };
}

/**
 * T053: Telegram webhook endpoint
 * Receives messages from Telegram and processes them
 */
http.route({
  path: "/telegram/webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      // Parse incoming Telegram update
      const update: TelegramUpdate = await request.json();

      console.log("Telegram webhook received:", {
        updateId: update.update_id,
        hasMessage: !!update.message,
      });

      // Validate update has a message
      if (!update.message || !update.message.text) {
        console.log("Ignoring update without text message");
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }

      const message = update.message;
      const telegramUserId = message.from.id.toString();
      const messageText = message.text!; // Already validated above
      const chatId = message.chat.id;

      console.log("Processing message:", {
        from: message.from.username || message.from.first_name,
        text: messageText,
        telegramUserId,
      });

      // T055: Determine which agent to route to
      // For now, we'll need to get the bot token from the request or environment
      // and match it to an agent
      const agent = await findAgentForTelegramBot(ctx, chatId);

      if (!agent) {
        console.error("No agent found for this Telegram bot");
        // Send error message to user
        await sendTelegramMessage(
          chatId,
          "Sorry, this bot is not configured correctly. Please contact the administrator.",
          process.env.TELEGRAM_BOT_TOKEN!
        );
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Check if conversation exists for this customer+agent
      const existingConversation = await ctx.runQuery(
        internal.telegram.findConversation,
        {
          organizationId: agent.organizationId,
          agentId: agent.agentId,
          customerId: telegramUserId,
        }
      );

      let conversationId: string;

      if (!existingConversation) {
        // Create new conversation
        const result = await ctx.runMutation(api.conversations.create, {
          agentId: agent.agentId,
          customerId: telegramUserId,
          channelType: "telegram",
          channelMetadata: {
            username: message.from.username,
            firstName: message.from.first_name,
            lastName: message.from.last_name,
            chatId: chatId,
          },
          initialMessage: messageText,
        });
        conversationId = result.conversationId;
        console.log("Created new conversation:", conversationId);
      } else {
        conversationId = existingConversation.conversationId;
        console.log("Using existing conversation:", conversationId);
      }

      // Create user message
      const timestamp = message.date * 1000; // Convert to milliseconds
      await ctx.runMutation(api.messages.create, {
        conversationId,
        content: messageText,
        timestamp,
      });

      // Generate and send AI response
      const messageId = `msg_${conversationId}_${timestamp}`;
      const response = await ctx.runMutation(api.messages.sendAgentResponse, {
        conversationId,
        userMessageId: messageId,
      });

      // Get the agent response message
      const agentMessage = await ctx.runQuery(internal.telegram.getMessageContent, {
        organizationId: agent.organizationId,
        messageId: response.agentMessageId,
      });

      if (agentMessage) {
        // Send response via Telegram
        const telegramResult = await sendTelegramMessage(
          chatId,
          agentMessage.content,
          agent.botToken
        );

        // Update delivery status
        await ctx.runMutation(internal.messages.updateDeliveryStatus, {
          messageId: response.agentMessageId,
          organizationId: agent.organizationId,
          status: telegramResult.success ? "sent" : "failed",
          error: telegramResult.error,
        });

        console.log("Response sent:", {
          conversationId,
          latency: response.latency,
          delivered: telegramResult.success,
        });
      }

      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Telegram webhook error:", error);
      // Return 200 to prevent Telegram from retrying
      return new Response(JSON.stringify({ ok: true, error: String(error) }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
  }),
});

/**
 * Helper function to find agent for Telegram bot
 * T055: Message routing logic
 *
 * Note: This is simplified - in production, we'd match based on bot token from webhook
 * For now, we'll return the first active Telegram-enabled agent we find
 */
async function findAgentForTelegramBot(
  _ctx: any,
  _chatId: number
): Promise<{
  organizationId: string;
  agentId: string;
  botToken: string;
} | null> {
  // TODO: Implement proper bot token matching
  // For now, use environment variable bot token and find first active agent
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    console.error("TELEGRAM_BOT_TOKEN not configured");
    return null;
  }

  // Query for active agents with Telegram enabled
  // Note: This would need to be an internal query that doesn't require auth
  // For the MVP, we'll use a hardcoded org or implement a public query

  return {
    organizationId: "org_01K705HQDNDMGPSC7PVEXV66MW", // TODO: Get from agent lookup
    agentId: "agent_default", // TODO: Get from agent lookup
    botToken: botToken,
  };
}

/**
 * Internal query to find active agents with Telegram enabled
 */
export const findActiveAgentsWithTelegram = internalQuery({
  args: {},
  handler: async (ctx) => {
    // Query all agents
    const allAgents = await ctx.db.query("agents").collect();

    // Filter for active agents with Telegram enabled
    const activeAgentsWithTelegram = allAgents.filter((agent) => {
      if (agent.status !== "active") return false;

      const telegramChannel = agent.channels?.find((ch) => ch.type === "telegram");
      return telegramChannel?.enabled === true;
    });

    // Return minimal data needed for routing
    return activeAgentsWithTelegram.map((agent) => ({
      organizationId: agent.organizationId,
      agentId: agent.agentId,
      name: agent.name,
    }));
  },
});

/**
 * Internal query to find existing conversation
 */
export const findConversation = internalQuery({
  args: {
    organizationId: v.string(),
    agentId: v.string(),
    customerId: v.string(),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db
      .query("conversations")
      .withIndex("by_organization_customer", (q) =>
        q.eq("organizationId", args.organizationId).eq("customerId", args.customerId)
      )
      .filter((q) =>
        q.and(
          q.eq(q.field("agentId"), args.agentId),
          q.or(
            q.eq(q.field("status"), "active"),
            q.eq(q.field("status"), "closed")
          )
        )
      )
      .first();

    return conversation
      ? {
          conversationId: conversation.conversationId,
          status: conversation.status,
        }
      : null;
  },
});

/**
 * Internal query to get message content
 */
export const getMessageContent = internalQuery({
  args: {
    organizationId: v.string(),
    messageId: v.string(),
  },
  handler: async (ctx, args) => {
    const message = await ctx.db
      .query("messages")
      .withIndex("by_message_id", (q) =>
        q.eq("organizationId", args.organizationId).eq("messageId", args.messageId)
      )
      .first();

    return message
      ? {
          content: message.content,
          sender: message.sender,
        }
      : null;
  },
});

export default http;
