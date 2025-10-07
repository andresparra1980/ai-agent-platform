/**
 * Messaging Adapter Interface
 *
 * Abstract interface for messaging platforms (Telegram, WhatsApp, etc.).
 * Provides consistent API for sending/receiving messages across different channels.
 */

/**
 * Incoming message parsed from messaging platform webhook
 */
export interface IncomingMessage {
  // Platform-specific message ID
  messageId: string;

  // Customer identifier (platform user ID)
  customerId: string;

  // Message content
  content: string;

  // Timestamp when message was sent
  timestamp: number;

  // Channel-specific metadata
  metadata: {
    // Customer name (if available)
    customerName?: string;

    // Customer username (if available)
    customerUsername?: string;

    // Customer phone (if available)
    customerPhone?: string;

    // Chat type (private, group, channel)
    chatType?: "private" | "group" | "channel";

    // Any additional platform-specific data
    extra?: Record<string, any>;
  };
}

/**
 * Outgoing message to send via messaging platform
 */
export interface OutgoingMessage {
  // Customer identifier (platform user ID)
  customerId: string;

  // Message content
  content: string;

  // Optional reply-to message ID
  replyTo?: string;

  // Optional formatting mode
  parseMode?: "Markdown" | "HTML" | "None";
}

/**
 * Result of sending a message
 */
export interface SendMessageResult {
  success: boolean;
  messageId?: string;
  error?: string;
  timestamp: number;
}

/**
 * Abstract messaging adapter interface
 * Implement this interface for each messaging platform (Telegram, WhatsApp, etc.)
 */
export interface MessagingAdapter {
  /**
   * Platform name (e.g., "telegram", "whatsapp")
   */
  readonly platform: "telegram" | "whatsapp";

  /**
   * Parse incoming webhook payload into standardized IncomingMessage
   *
   * @param payload - Raw webhook payload from messaging platform
   * @returns Parsed IncomingMessage or null if payload is invalid
   */
  parseIncomingMessage(payload: any): IncomingMessage | null;

  /**
   * Send message to customer via messaging platform
   *
   * @param message - Outgoing message to send
   * @param config - Platform-specific configuration (bot token, etc.)
   * @returns Result of sending message
   */
  sendMessage(
    message: OutgoingMessage,
    config: Record<string, any>
  ): Promise<SendMessageResult>;

  /**
   * Validate webhook payload (signature, authentication, etc.)
   *
   * @param payload - Raw webhook payload
   * @param secret - Platform-specific webhook secret
   * @returns true if payload is valid, false otherwise
   */
  validateWebhook(payload: any, secret?: string): boolean;

  /**
   * Get agent identifier from webhook payload
   * Used to route incoming messages to the correct agent
   *
   * @param payload - Raw webhook payload
   * @param config - Platform-specific configuration
   * @returns Agent identifier or null if not found
   */
  getAgentId(payload: any, config: Record<string, any>): string | null;
}

/**
 * Registry of available messaging adapters
 * Add new adapters here as they are implemented
 */
export class MessagingAdapterRegistry {
  private adapters = new Map<string, MessagingAdapter>();

  /**
   * Register a messaging adapter
   */
  register(adapter: MessagingAdapter): void {
    this.adapters.set(adapter.platform, adapter);
  }

  /**
   * Get adapter by platform name
   */
  get(platform: "telegram" | "whatsapp"): MessagingAdapter | undefined {
    return this.adapters.get(platform);
  }

  /**
   * Check if platform is supported
   */
  has(platform: string): boolean {
    return this.adapters.has(platform);
  }

  /**
   * Get all registered platforms
   */
  getPlatforms(): string[] {
    return Array.from(this.adapters.keys());
  }
}

/**
 * Global adapter registry instance
 */
export const adapterRegistry = new MessagingAdapterRegistry();

/**
 * Helper: Extract common message metadata
 */
export function extractMessageMetadata(
  customerName?: string,
  customerUsername?: string,
  customerPhone?: string,
  extra?: Record<string, any>
) {
  return {
    customerName,
    customerUsername,
    customerPhone,
    extra,
  };
}
