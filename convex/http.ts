/**
 * HTTP Routes for Convex
 *
 * All HTTP routes must be defined or imported here.
 * Convex only uses the router exported from this file.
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
 * Telegram webhook endpoint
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
      const messageText = message.text!;
      const chatId = message.chat.id;

      console.log("Processing message:", {
        from: message.from.username || message.from.first_name,
        text: messageText,
        telegramUserId,
      });

      // Find agent for this Telegram bot
      const agent = await findAgentForTelegramBot(ctx, chatId);

      if (!agent) {
        console.error("No agent found for this Telegram bot");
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

      // Check if conversation exists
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
        // Create new conversation using internal mutation (no auth required for webhooks)
        const result = await ctx.runMutation(internal.conversations.createFromWebhook, {
          organizationId: agent.organizationId,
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
      const timestamp = message.date * 1000;
      await ctx.runMutation(internal.messages.createFromWebhook, {
        organizationId: agent.organizationId,
        conversationId,
        content: messageText,
        timestamp,
      });

      // Generate and send AI response
      const messageId = `msg_${conversationId}_${timestamp}`;
      const response = await ctx.runAction(internal.messages_actions.sendAgentResponseFromWebhook, {
        organizationId: agent.organizationId,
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
      return new Response(JSON.stringify({ ok: true, error: String(error) }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
  }),
});

/**
 * Helper function to find agent for Telegram bot
 * For MVP: Uses environment TELEGRAM_BOT_TOKEN and finds first active agent with Telegram enabled
 */
async function findAgentForTelegramBot(
  ctx: any,
  _chatId: number
): Promise<{
  organizationId: string;
  agentId: string;
  botToken: string;
} | null> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    console.error("TELEGRAM_BOT_TOKEN not configured");
    return null;
  }

  // Query for active agents with Telegram channel enabled
  // For MVP with single bot token, return first matching agent
  const agents = await ctx.runQuery(internal.telegram.findActiveAgentsWithTelegram);

  if (!agents || agents.length === 0) {
    console.error("No active agents with Telegram channel found");
    return null;
  }

  // Use first active agent (MVP: single bot token maps to first agent)
  const agent = agents[0];
  return {
    organizationId: agent.organizationId,
    agentId: agent.agentId,
    botToken: botToken,
  };
}

export default http;
