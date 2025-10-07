/**
 * LangSmith Configuration for AI Observability
 *
 * Provides tracing configuration for LangChain operations.
 * All AI model calls should be traced through LangSmith for debugging and monitoring.
 */

/**
 * LangSmith environment configuration
 * These should be set in your Convex environment variables
 */
export const LANGSMITH_CONFIG = {
  // LangSmith API key (required for tracing)
  apiKey: process.env.LANGSMITH_API_KEY,

  // LangSmith project name (optional, defaults to "default")
  project: process.env.LANGSMITH_PROJECT || "ai-agent-platform",

  // Enable/disable tracing (defaults to true in production)
  enabled:
    process.env.LANGSMITH_TRACING_ENABLED === "true" ||
    process.env.NODE_ENV === "production",

  // LangSmith API endpoint (optional, uses default)
  endpoint: process.env.LANGSMITH_ENDPOINT || "https://api.smith.langchain.com",
};

/**
 * Check if LangSmith tracing is configured and enabled
 */
export function isLangSmithEnabled(): boolean {
  return LANGSMITH_CONFIG.enabled && !!LANGSMITH_CONFIG.apiKey;
}

/**
 * Get LangSmith configuration for LangChain callbacks
 *
 * @returns Configuration object for LangChain callbacks
 */
export function getLangSmithConfig() {
  if (!isLangSmithEnabled()) {
    return null;
  }

  return {
    callbacks: [
      // LangChain will automatically detect LANGSMITH_API_KEY env var
      // and enable tracing if configured
    ],
    metadata: {
      project: LANGSMITH_CONFIG.project,
    },
  };
}

/**
 * Create trace metadata for a conversation
 *
 * @param organizationId - Organization ID for the conversation
 * @param agentId - Agent ID handling the conversation
 * @param conversationId - Conversation ID
 * @param customerId - Customer ID
 * @returns Metadata object for LangSmith trace
 */
export function createTraceMetadata(
  organizationId: string,
  agentId: string,
  conversationId: string,
  customerId: string
) {
  return {
    organizationId,
    agentId,
    conversationId,
    customerId,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Environment variables required for LangSmith
 * Add these to your Convex environment:
 *
 * LANGSMITH_API_KEY=your-api-key
 * LANGSMITH_PROJECT=ai-agent-platform (optional)
 * LANGSMITH_TRACING_ENABLED=true (optional, defaults to true in production)
 */
export const REQUIRED_ENV_VARS = {
  LANGSMITH_API_KEY: "Required for LangSmith tracing",
  LANGSMITH_PROJECT: "Optional - defaults to 'ai-agent-platform'",
  LANGSMITH_TRACING_ENABLED: "Optional - defaults to true in production",
} as const;

/**
 * Validate LangSmith configuration
 * Call this during initialization to ensure proper setup
 */
export function validateLangSmithConfig(): {
  valid: boolean;
  warnings: string[];
} {
  const warnings: string[] = [];

  if (!LANGSMITH_CONFIG.apiKey) {
    warnings.push(
      "LANGSMITH_API_KEY not set - tracing will be disabled. " +
      "Set this in Convex environment variables for production observability."
    );
  }

  if (!LANGSMITH_CONFIG.project) {
    warnings.push(
      "LANGSMITH_PROJECT not set - using default project name 'ai-agent-platform'"
    );
  }

  return {
    valid: LANGSMITH_CONFIG.enabled && !!LANGSMITH_CONFIG.apiKey,
    warnings,
  };
}
