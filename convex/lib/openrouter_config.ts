/**
 * OpenRouter Configuration for Multi-Model LLM Access
 *
 * OpenRouter provides unified API access to 100+ LLM models from multiple providers
 * (OpenAI, Anthropic, Meta, Google, Mistral, etc.) through a single integration.
 */

/**
 * OpenRouter API configuration
 */
export const OPENROUTER_CONFIG = {
  // OpenRouter API key (required)
  apiKey: process.env.OPENROUTER_API_KEY,

  // OpenRouter API base URL (OpenAI-compatible)
  baseUrl: "https://openrouter.ai/api/v1",

  // Default model to use if not specified in agent config
  defaultModel: "anthropic/claude-3-sonnet-20240229",

  // Request timeout in milliseconds
  timeout: 30000, // 30 seconds

  // Retry configuration
  maxRetries: 2,
  retryDelay: 1000, // 1 second
};

/**
 * Popular model configurations with metadata
 * Use these for agent creator UI dropdown
 */
export const AVAILABLE_MODELS = [
  // Anthropic Models
  {
    id: "anthropic/claude-3-opus-20240229",
    name: "Claude 3 Opus",
    provider: "Anthropic",
    contextWindow: 200000,
    costPer1kTokens: { prompt: 0.015, completion: 0.075 },
    description: "Most powerful, best for complex tasks",
    recommended: true,
  },
  {
    id: "anthropic/claude-3-sonnet-20240229",
    name: "Claude 3 Sonnet",
    provider: "Anthropic",
    contextWindow: 200000,
    costPer1kTokens: { prompt: 0.003, completion: 0.015 },
    description: "Balanced performance and cost",
    recommended: true,
  },
  {
    id: "anthropic/claude-3-haiku-20240307",
    name: "Claude 3 Haiku",
    provider: "Anthropic",
    contextWindow: 200000,
    costPer1kTokens: { prompt: 0.00025, completion: 0.00125 },
    description: "Fastest, most cost-effective",
  },

  // OpenAI Models
  {
    id: "openai/gpt-4-turbo-preview",
    name: "GPT-4 Turbo",
    provider: "OpenAI",
    contextWindow: 128000,
    costPer1kTokens: { prompt: 0.01, completion: 0.03 },
    description: "Latest GPT-4, large context window",
    recommended: true,
  },
  {
    id: "openai/gpt-4",
    name: "GPT-4",
    provider: "OpenAI",
    contextWindow: 8192,
    costPer1kTokens: { prompt: 0.03, completion: 0.06 },
    description: "Powerful reasoning, creative tasks",
  },
  {
    id: "openai/gpt-3.5-turbo",
    name: "GPT-3.5 Turbo",
    provider: "OpenAI",
    contextWindow: 16385,
    costPer1kTokens: { prompt: 0.0005, completion: 0.0015 },
    description: "Fast and economical",
  },

  // Meta Models
  {
    id: "meta-llama/llama-3-70b-instruct",
    name: "Llama 3 70B",
    provider: "Meta",
    contextWindow: 8192,
    costPer1kTokens: { prompt: 0.0007, completion: 0.0009 },
    description: "Open source, good performance",
  },

  // Google Models
  {
    id: "google/gemini-pro",
    name: "Gemini Pro",
    provider: "Google",
    contextWindow: 32768,
    costPer1kTokens: { prompt: 0.0005, completion: 0.0015 },
    description: "Fast, multimodal capable",
  },

  // Mistral Models
  {
    id: "mistralai/mistral-large-latest",
    name: "Mistral Large",
    provider: "Mistral AI",
    contextWindow: 32000,
    costPer1kTokens: { prompt: 0.008, completion: 0.024 },
    description: "Strong European alternative",
  },
] as const;

/**
 * Model capabilities and constraints
 */
export const MODEL_CONSTRAINTS = {
  minTemperature: 0.0,
  maxTemperature: 2.0,
  defaultTemperature: 0.7,

  minMaxTokens: 100,
  maxMaxTokens: 4096,
  defaultMaxTokens: 1024,

  minTopP: 0.0,
  maxTopP: 1.0,
  defaultTopP: 1.0,
} as const;

/**
 * Validate OpenRouter configuration
 */
export function validateOpenRouterConfig(): {
  valid: boolean;
  error?: string;
} {
  if (!OPENROUTER_CONFIG.apiKey) {
    return {
      valid: false,
      error:
        "OPENROUTER_API_KEY not set. Add it to Convex environment variables.",
    };
  }

  return { valid: true };
}

/**
 * Get model by ID
 */
export function getModelById(modelId: string) {
  return AVAILABLE_MODELS.find((m) => m.id === modelId);
}

/**
 * Get recommended models for agent creators
 */
export function getRecommendedModels() {
  return AVAILABLE_MODELS.filter((m) => 'recommended' in m && m.recommended);
}

/**
 * Validate model configuration from agent config
 */
export function validateModelConfig(config: {
  modelName: string;
  temperature: number;
  maxTokens: number;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Validate model exists
  const model = getModelById(config.modelName);
  if (!model) {
    errors.push(
      `Unknown model: ${config.modelName}. Use one of the available models.`
    );
  }

  // Validate temperature
  if (
    config.temperature < MODEL_CONSTRAINTS.minTemperature ||
    config.temperature > MODEL_CONSTRAINTS.maxTemperature
  ) {
    errors.push(
      `Temperature must be between ${MODEL_CONSTRAINTS.minTemperature} and ${MODEL_CONSTRAINTS.maxTemperature}`
    );
  }

  // Validate maxTokens
  if (
    config.maxTokens < MODEL_CONSTRAINTS.minMaxTokens ||
    config.maxTokens > MODEL_CONSTRAINTS.maxMaxTokens
  ) {
    errors.push(
      `maxTokens must be between ${MODEL_CONSTRAINTS.minMaxTokens} and ${MODEL_CONSTRAINTS.maxMaxTokens}`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Calculate estimated cost for a conversation turn
 *
 * @param modelId - Model ID
 * @param promptTokens - Number of prompt tokens
 * @param completionTokens - Number of completion tokens
 * @returns Estimated cost in USD
 */
export function estimateCost(
  modelId: string,
  promptTokens: number,
  completionTokens: number
): number {
  const model = getModelById(modelId);
  if (!model) return 0;

  const promptCost = (promptTokens / 1000) * model.costPer1kTokens.prompt;
  const completionCost =
    (completionTokens / 1000) * model.costPer1kTokens.completion;

  return promptCost + completionCost;
}

/**
 * OpenRouter request headers
 * Use these when making direct API calls
 */
export function getOpenRouterHeaders(referer?: string) {
  return {
    Authorization: `Bearer ${OPENROUTER_CONFIG.apiKey}`,
    "HTTP-Referer": referer || "https://ai-agent-platform.com",
    "X-Title": "AI Agent Platform",
    "Content-Type": "application/json",
  };
}
