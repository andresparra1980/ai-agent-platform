/**
 * Conversation Memory Management
 *
 * T051: Manages conversation context and memory for LangChain.
 * Loads recent messages from Convex and formats them for AI models.
 *
 * Phase 5: User Story 2 - Memory Management
 */

import { Doc } from "../_generated/dataModel";
import { ConversationMessage } from "./orchestrator";

/**
 * Load conversation context from messages
 *
 * Retrieves the last N messages from conversation history and formats them
 * for use in LangChain prompts.
 *
 * @param messages - All messages from Convex query (already filtered and sorted)
 * @param contextWindowSize - Number of messages to include (from agent config)
 * @returns Formatted conversation history
 */
export function loadConversationContext(
  messages: Doc<"messages">[],
  contextWindowSize: number
): ConversationMessage[] {
  // Take the last N messages (most recent)
  const recentMessages = messages.slice(-contextWindowSize);

  // Convert to ConversationMessage format
  return recentMessages.map((msg) => ({
    sender: msg.sender,
    content: msg.content,
    timestamp: msg.timestamp,
  }));
}

/**
 * Format conversation context as text (for debugging/logging)
 *
 * @param context - Conversation messages
 * @returns Human-readable conversation history
 */
export function formatContextAsText(context: ConversationMessage[]): string {
  return context
    .map((msg) => {
      const role = msg.sender === "user" ? "User" : "Agent";
      const timestamp = new Date(msg.timestamp).toISOString();
      return `[${timestamp}] ${role}: ${msg.content}`;
    })
    .join("\n");
}

/**
 * Calculate context statistics
 *
 * Provides metadata about conversation context for monitoring
 *
 * @param context - Conversation messages
 * @returns Statistics object
 */
export function getContextStats(context: ConversationMessage[]): {
  messageCount: number;
  userMessages: number;
  agentMessages: number;
  totalChars: number;
  avgMessageLength: number;
} {
  const userMessages = context.filter((m) => m.sender === "user").length;
  const agentMessages = context.filter((m) => m.sender === "agent").length;
  const totalChars = context.reduce((sum, m) => sum + m.content.length, 0);

  return {
    messageCount: context.length,
    userMessages,
    agentMessages,
    totalChars,
    avgMessageLength: context.length > 0 ? totalChars / context.length : 0,
  };
}

/**
 * Summarize long conversations (future enhancement)
 *
 * When conversation history exceeds context window, summarize older messages
 * to preserve context while reducing token usage.
 *
 * NOTE: This is a placeholder for future implementation.
 * Currently, we just truncate to context window size.
 *
 * @param messages - All conversation messages
 * @param contextWindowSize - Max messages to keep
 * @returns Summarized context (currently just truncated)
 */
export async function summarizeConversation(
  messages: Doc<"messages">[],
  contextWindowSize: number
): Promise<ConversationMessage[]> {
  // TODO: Implement LangChain summarization chain
  // For now, just return recent messages (same as loadConversationContext)
  return loadConversationContext(messages, contextWindowSize);
}

/**
 * Validate context window size
 *
 * Ensures context window size is within acceptable bounds
 *
 * @param size - Requested context window size
 * @returns Validated size (clamped to min/max)
 */
export function validateContextWindowSize(size: number): number {
  const MIN_CONTEXT_SIZE = 2; // At least 2 messages (1 turn)
  const MAX_CONTEXT_SIZE = 50; // Max 50 messages (25 turns)

  if (size < MIN_CONTEXT_SIZE) {
    console.warn(`Context window size ${size} too small, using ${MIN_CONTEXT_SIZE}`);
    return MIN_CONTEXT_SIZE;
  }

  if (size > MAX_CONTEXT_SIZE) {
    console.warn(`Context window size ${size} too large, using ${MAX_CONTEXT_SIZE}`);
    return MAX_CONTEXT_SIZE;
  }

  return size;
}
