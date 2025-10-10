/**
 * Agent Configuration Loader for LangChain
 *
 * T052: Loads agent configuration from Convex and formats it for LangChain orchestrator.
 * Maps agent config JSON to LangChain-compatible format.
 *
 * Phase 5: User Story 2 - Configuration Loading
 */

import { Doc } from "../_generated/dataModel";
import { OrchestratorConfig, normalizeModelName } from "./orchestrator";

/**
 * T074, T075: Load agent configuration and convert to LangChain format
 *
 * @param agentConfig - Agent configuration from Convex
 * @returns LangChain orchestrator configuration
 */
export function loadAgentConfig(agentConfig: Doc<"agentConfigs">): OrchestratorConfig {
  const config = agentConfig.config;

  return {
    modelName: normalizeModelName(config.model.modelName),
    temperature: config.model.temperature,
    maxTokens: config.model.maxTokens,
    systemPrompt: config.systemPrompt,
    language: config.language,
    personality: {
      tone: config.personality.tone,
      verbosity: config.personality.verbosity,
      traits: config.personality.traits, // T074: Custom personality traits
    },
    customRules: config.customRules, // T074: Simple custom rules
    rules: config.rules,
    responseTemplates: config.responseTemplates,
  };
}

/**
 * Validate agent configuration
 *
 * Ensures all required fields are present and within acceptable ranges
 *
 * @param config - Agent configuration to validate
 * @returns Validation result with errors if any
 */
export function validateAgentConfig(config: Doc<"agentConfigs">["config"]): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // Validate model settings
  if (!config.model?.modelName) {
    errors.push("Model name is required");
  }

  if (config.model?.temperature < 0 || config.model?.temperature > 1) {
    errors.push("Temperature must be between 0 and 1");
  }

  if (config.model?.maxTokens < 100 || config.model?.maxTokens > 4000) {
    errors.push("Max tokens must be between 100 and 4000");
  }

  // Validate language
  if (!config.language || config.language.trim() === "") {
    errors.push("Language is required");
  }

  // Validate system prompt
  if (!config.systemPrompt || config.systemPrompt.trim() === "") {
    errors.push("System prompt is required");
  }

  // Validate personality
  if (!config.personality?.tone) {
    errors.push("Personality tone is required");
  }

  if (!config.personality?.verbosity) {
    errors.push("Personality verbosity is required");
  }

  // Validate memory settings
  if (config.memory?.contextWindowSize) {
    if (config.memory.contextWindowSize < 2 || config.memory.contextWindowSize > 50) {
      errors.push("Context window size must be between 2 and 50");
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Get default agent configuration
 *
 * Returns sensible defaults for agent configuration
 * Used when creating new agents
 *
 * @returns Default configuration object
 */
export function getDefaultAgentConfig(): Doc<"agentConfigs">["config"] {
  return {
    language: "en",
    personality: {
      tone: "casual",
      verbosity: "concise",
    },
    systemPrompt:
      "You are a helpful AI assistant. Answer questions clearly and concisely.",
    rules: [],
    responseTemplates: {
      greeting: "Hello! How can I help you today?",
      farewell: "Thank you for chatting with me. Have a great day!",
      fallback:
        "I'm sorry, I didn't quite understand that. Could you please rephrase?",
    },
    allowedActions: ["answer_questions"],
    model: {
      modelName: "anthropic/claude-3-sonnet", // Good balance of quality/speed/cost via OpenRouter
      temperature: 0.7,
      maxTokens: 1000,
    },
    memory: {
      contextWindowSize: 10,
      summarization: false,
    },
  };
}

/**
 * Merge partial config updates with existing config
 *
 * Used when updating agent configuration (partial updates)
 *
 * @param existing - Current configuration
 * @param updates - Partial updates to apply
 * @returns Merged configuration
 */
export function mergeAgentConfig(
  existing: Doc<"agentConfigs">["config"],
  updates: Partial<Doc<"agentConfigs">["config"]>
): Doc<"agentConfigs">["config"] {
  return {
    language: updates.language ?? existing.language,
    personality: {
      tone: updates.personality?.tone ?? existing.personality.tone,
      verbosity: updates.personality?.verbosity ?? existing.personality.verbosity,
    },
    systemPrompt: updates.systemPrompt ?? existing.systemPrompt,
    rules: updates.rules ?? existing.rules,
    responseTemplates: {
      greeting:
        updates.responseTemplates?.greeting ?? existing.responseTemplates?.greeting,
      farewell:
        updates.responseTemplates?.farewell ?? existing.responseTemplates?.farewell,
      fallback:
        updates.responseTemplates?.fallback ?? existing.responseTemplates?.fallback,
    },
    allowedActions: updates.allowedActions ?? existing.allowedActions,
    model: {
      modelName: updates.model?.modelName ?? existing.model.modelName,
      temperature: updates.model?.temperature ?? existing.model.temperature,
      maxTokens: updates.model?.maxTokens ?? existing.model.maxTokens,
    },
    memory: {
      contextWindowSize:
        updates.memory?.contextWindowSize ?? existing.memory.contextWindowSize,
      summarization: updates.memory?.summarization ?? existing.memory.summarization,
    },
  };
}
