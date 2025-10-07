/**
 * Telegram Bot API Client
 *
 * Implements MessagingAdapter interface for Telegram Bot API.
 * Handles sending/receiving messages, webhook validation, and message parsing.
 */

import {
  MessagingAdapter,
  IncomingMessage,
  OutgoingMessage,
  SendMessageResult,
} from "./messaging_adapter";

/**
 * Telegram Update structure (simplified)
 * Full spec: https://core.telegram.org/bots/api#update
 */
export interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    from: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
      is_bot: boolean;
    };
    chat: {
      id: number;
      type: "private" | "group" | "supergroup" | "channel";
      title?: string;
      username?: string;
    };
    date: number;
    text?: string;
  };
}

/**
 * Telegram Bot API configuration
 */
export interface TelegramConfig {
  botToken: string;
  webhookSecret?: string;
}

/**
 * Telegram adapter implementation
 */
export class TelegramAdapter implements MessagingAdapter {
  readonly platform = "telegram" as const;

  /**
   * Parse incoming Telegram webhook update into standardized IncomingMessage
   */
  parseIncomingMessage(payload: any): IncomingMessage | null {
    const update = payload as TelegramUpdate;

    // Validate update structure
    if (!update.message || !update.message.text || !update.message.from) {
      return null;
    }

    const message = update.message;
    const from = message.from;

    // Build customer name
    const customerName = from.last_name
      ? `${from.first_name} ${from.last_name}`
      : from.first_name;

    return {
      messageId: message.message_id.toString(),
      customerId: from.id.toString(),
      content: message.text,
      timestamp: message.date * 1000, // Convert to milliseconds
      metadata: {
        customerName,
        customerUsername: from.username,
        chatType: message.chat.type,
        extra: {
          chatId: message.chat.id,
          chatTitle: message.chat.title,
        },
      },
    };
  }

  /**
   * Send message to Telegram user
   */
  async sendMessage(
    message: OutgoingMessage,
    config: Record<string, any>
  ): Promise<SendMessageResult> {
    const telegramConfig = config as TelegramConfig;

    if (!telegramConfig.botToken) {
      return {
        success: false,
        error: "Telegram bot token not configured",
        timestamp: Date.now(),
      };
    }

    try {
      const response = await fetch(
        `https://api.telegram.org/bot${telegramConfig.botToken}/sendMessage`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chat_id: message.customerId,
            text: message.content,
            parse_mode: message.parseMode || undefined,
            reply_to_message_id: message.replyTo
              ? parseInt(message.replyTo)
              : undefined,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.ok) {
        return {
          success: false,
          error: data.description || `Telegram API error: ${response.status}`,
          timestamp: Date.now(),
        };
      }

      return {
        success: true,
        messageId: data.result.message_id.toString(),
        timestamp: Date.now(),
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown error sending message",
        timestamp: Date.now(),
      };
    }
  }

  /**
   * Validate Telegram webhook payload
   * Currently just checks structure - can add secret token validation
   */
  validateWebhook(payload: any, secret?: string): boolean {
    const update = payload as TelegramUpdate;

    // Basic structure validation
    if (typeof update.update_id !== "number") {
      return false;
    }

    // If webhook secret is configured, validate it
    // Telegram sends X-Telegram-Bot-Api-Secret-Token header
    // This would be validated in the HTTP action layer
    if (secret) {
      // Secret validation handled in HTTP action
      // This method just validates payload structure
    }

    return true;
  }

  /**
   * Get agent ID from webhook payload
   * For Telegram, we need to look up which agent is configured for this bot token
   */
  getAgentId(payload: any, config: Record<string, any>): string | null {
    // Agent ID is stored in config when the bot is configured
    return config.agentId || null;
  }

  /**
   * Set webhook for Telegram bot
   * Call this when deploying an agent with Telegram channel
   */
  async setWebhook(
    botToken: string,
    webhookUrl: string,
    secretToken?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch(
        `https://api.telegram.org/bot${botToken}/setWebhook`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url: webhookUrl,
            secret_token: secretToken,
            allowed_updates: ["message"], // Only receive message updates
            drop_pending_updates: true, // Drop old updates
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.ok) {
        return {
          success: false,
          error: data.description || `Failed to set webhook: ${response.status}`,
        };
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Get webhook info (for debugging)
   */
  async getWebhookInfo(botToken: string): Promise<any> {
    try {
      const response = await fetch(
        `https://api.telegram.org/bot${botToken}/getWebhookInfo`
      );

      const data = await response.json();
      return data.result;
    } catch (error) {
      return null;
    }
  }

  /**
   * Delete webhook (revert to polling mode)
   */
  async deleteWebhook(botToken: string): Promise<{ success: boolean }> {
    try {
      const response = await fetch(
        `https://api.telegram.org/bot${botToken}/deleteWebhook`,
        { method: "POST" }
      );

      const data = await response.json();
      return { success: data.ok };
    } catch (error) {
      return { success: false };
    }
  }
}

/**
 * Create and export Telegram adapter instance
 */
export const telegramAdapter = new TelegramAdapter();
