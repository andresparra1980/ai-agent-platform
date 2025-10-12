/**
 * Telegram Bot API Client
 *
 * T054: Wrapper for Telegram Bot API to send and receive messages
 * T059: Error handling for Telegram API failures
 *
 * Phase 5: User Story 2 - Telegram Integration
 */

/**
 * Telegram API response for sendMessage
 */
interface TelegramResponse {
  ok: boolean;
  result?: {
    message_id: number;
    from: {
      id: number;
      is_bot: boolean;
      first_name: string;
      username: string;
    };
    chat: {
      id: number;
      type: string;
    };
    date: number;
    text: string;
  };
  error_code?: number;
  description?: string;
}

/**
 * Result of sending a Telegram message
 */
export interface TelegramSendResult {
  success: boolean;
  messageId?: number;
  error?: string;
}

/**
 * Send message via Telegram Bot API
 *
 * @param chatId - Telegram chat ID to send message to
 * @param text - Message text to send
 * @param botToken - Telegram bot token
 * @returns Send result with success status
 */
export async function sendTelegramMessage(
  chatId: number,
  text: string,
  botToken: string
): Promise<TelegramSendResult> {
  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;

    // Try sending with Markdown first
    let response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: text,
        parse_mode: "Markdown", // Support markdown formatting
      }),
    });

    let data: TelegramResponse = await response.json();

    // If parsing entities failed, retry without parse_mode (plain text)
    if (!data.ok && data.description?.includes("can't parse entities")) {
      console.log("Markdown parsing failed, retrying as plain text...");

      response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: text,
          // No parse_mode - send as plain text
        }),
      });

      data = await response.json();
    }

    if (!data.ok) {
      console.error("Telegram API error:", {
        errorCode: data.error_code,
        description: data.description,
      });

      return {
        success: false,
        error: data.description || "Unknown Telegram API error",
      };
    }

    return {
      success: true,
      messageId: data.result?.message_id,
    };
  } catch (error) {
    console.error("Telegram send error:", error);
    return {
      success: false,
      error: String(error),
    };
  }
}

/**
 * Set Telegram webhook URL
 *
 * @param webhookUrl - Full URL for webhook (e.g., https://your-deployment.convex.site/telegram/webhook)
 * @param botToken - Telegram bot token
 * @returns Success status
 */
export async function setTelegramWebhook(
  webhookUrl: string,
  botToken: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const url = `https://api.telegram.org/bot${botToken}/setWebhook`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: webhookUrl,
        allowed_updates: ["message"], // Only receive message updates
      }),
    });

    const data: TelegramResponse = await response.json();

    if (!data.ok) {
      return {
        success: false,
        error: data.description || "Failed to set webhook",
      };
    }

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: String(error),
    };
  }
}

/**
 * Get webhook info
 *
 * @param botToken - Telegram bot token
 * @returns Webhook information
 */
export async function getWebhookInfo(botToken: string): Promise<{
  success: boolean;
  url?: string;
  pendingUpdateCount?: number;
  error?: string;
}> {
  try {
    const url = `https://api.telegram.org/bot${botToken}/getWebhookInfo`;

    const response = await fetch(url, {
      method: "GET",
    });

    const data: any = await response.json();

    if (!data.ok) {
      return {
        success: false,
        error: data.description || "Failed to get webhook info",
      };
    }

    return {
      success: true,
      url: data.result.url,
      pendingUpdateCount: data.result.pending_update_count,
    };
  } catch (error) {
    return {
      success: false,
      error: String(error),
    };
  }
}

/**
 * Delete webhook (for testing/cleanup)
 *
 * @param botToken - Telegram bot token
 * @returns Success status
 */
export async function deleteWebhook(botToken: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const url = `https://api.telegram.org/bot${botToken}/deleteWebhook`;

    const response = await fetch(url, {
      method: "POST",
    });

    const data: TelegramResponse = await response.json();

    if (!data.ok) {
      return {
        success: false,
        error: data.description || "Failed to delete webhook",
      };
    }

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: String(error),
    };
  }
}

/**
 * Validate Telegram bot token
 *
 * @param botToken - Telegram bot token to validate
 * @returns Validation result with bot info
 */
export async function validateBotToken(botToken: string): Promise<{
  valid: boolean;
  botUsername?: string;
  botId?: number;
  error?: string;
}> {
  try {
    const url = `https://api.telegram.org/bot${botToken}/getMe`;

    const response = await fetch(url, {
      method: "GET",
    });

    const data: any = await response.json();

    if (!data.ok) {
      return {
        valid: false,
        error: data.description || "Invalid bot token",
      };
    }

    return {
      valid: true,
      botUsername: data.result.username,
      botId: data.result.id,
    };
  } catch (error) {
    return {
      valid: false,
      error: String(error),
    };
  }
}
