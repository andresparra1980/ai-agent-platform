/**
 * T034: Validation Utilities
 *
 * Additional validation functions for agent creation and configuration.
 */

import { validationError, validateStringLength, validateNumberRange } from "./errors";

/**
 * Validate agent configuration schema
 */
export function validateAgentConfig(config: any): void {
  // Language validation
  const supportedLanguages = ["en", "es", "fr", "de", "pt", "it", "nl", "pl", "ru", "zh", "ja", "ko"];
  if (!supportedLanguages.includes(config.language)) {
    throw validationError(`Unsupported language: ${config.language}. Supported: ${supportedLanguages.join(", ")}`);
  }

  // Personality validation
  if (!["formal", "casual"].includes(config.personality.tone)) {
    throw validationError("Invalid tone: must be 'formal' or 'casual'");
  }

  if (!["concise", "detailed"].includes(config.personality.verbosity)) {
    throw validationError("Invalid verbosity: must be 'concise' or 'detailed'");
  }

  // System prompt validation (if provided)
  if (config.systemPrompt) {
    validateStringLength(config.systemPrompt, "systemPrompt", 1, 5000);
  }

  // Model validation
  validateModelConfig(config.model);

  // Memory validation
  validateMemoryConfig(config.memory);

  // Rules validation
  if (config.rules) {
    validateRules(config.rules);
  }

  // Response templates validation
  if (config.responseTemplates) {
    validateResponseTemplates(config.responseTemplates);
  }

  // Allowed actions validation
  if (config.allowedActions) {
    validateAllowedActions(config.allowedActions);
  }
}

/**
 * Validate model configuration
 */
export function validateModelConfig(model: any): void {
  // Model name validation
  const validModels = [
    "anthropic/claude-3-opus-20240229",
    "anthropic/claude-3-sonnet-20240229",
    "anthropic/claude-3-haiku-20240307",
    "openai/gpt-4-turbo-preview",
    "openai/gpt-4",
    "openai/gpt-3.5-turbo",
    "meta-llama/llama-3-70b-instruct",
    "google/gemini-pro",
    "mistralai/mistral-large-latest",
  ];

  if (!validModels.includes(model.modelName)) {
    throw validationError(
      `Invalid model: ${model.modelName}. Must be one of: ${validModels.join(", ")}`
    );
  }

  // Temperature validation
  validateNumberRange(model.temperature, "temperature", 0.0, 2.0);

  // Max tokens validation
  validateNumberRange(model.maxTokens, "maxTokens", 100, 4096);
}

/**
 * Validate memory configuration
 */
export function validateMemoryConfig(memory: any): void {
  // Context window size validation
  validateNumberRange(memory.contextWindowSize, "contextWindowSize", 2, 50);

  // Summarization validation
  if (typeof memory.summarization !== "boolean") {
    throw validationError("summarization must be a boolean");
  }
}

/**
 * Validate custom rules
 */
export function validateRules(rules: any[]): void {
  if (!Array.isArray(rules)) {
    throw validationError("rules must be an array");
  }

  for (const rule of rules) {
    if (!rule.type || typeof rule.type !== "string") {
      throw validationError("Each rule must have a 'type' string");
    }

    if (!rule.value || typeof rule.value !== "string") {
      throw validationError("Each rule must have a 'value' string");
    }

    if (typeof rule.enabled !== "boolean") {
      throw validationError("Each rule must have an 'enabled' boolean");
    }

    validateStringLength(rule.type, "rule.type", 1, 100);
    validateStringLength(rule.value, "rule.value", 1, 1000);
  }
}

/**
 * Validate response templates
 */
export function validateResponseTemplates(templates: any): void {
  const validKeys = ["greeting", "farewell", "fallback"];

  for (const key of Object.keys(templates)) {
    if (!validKeys.includes(key)) {
      throw validationError(
        `Invalid template key: ${key}. Valid keys: ${validKeys.join(", ")}`
      );
    }

    if (templates[key]) {
      validateStringLength(templates[key], `template.${key}`, 1, 1000);
    }
  }
}

/**
 * Validate allowed actions
 */
export function validateAllowedActions(actions: any[]): void {
  if (!Array.isArray(actions)) {
    throw validationError("allowedActions must be an array");
  }

  const validActions = [
    "answer_questions",
    "take_orders",
    "schedule_appointments",
    "provide_support",
    "collect_feedback",
  ];

  for (const action of actions) {
    if (!validActions.includes(action)) {
      throw validationError(
        `Invalid action: ${action}. Valid actions: ${validActions.join(", ")}`
      );
    }
  }

  if (actions.length === 0) {
    throw validationError("At least one action must be allowed");
  }
}

/**
 * Validate agent name uniqueness (helper for agents.create)
 */
export function normalizeAgentName(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Validate channel configuration
 */
export function validateChannelConfig(channel: any): void {
  if (!["telegram", "whatsapp"].includes(channel.type)) {
    throw validationError("Invalid channel type: must be 'telegram' or 'whatsapp'");
  }

  if (typeof channel.enabled !== "boolean") {
    throw validationError("channel.enabled must be a boolean");
  }

  // Telegram-specific validation
  if (channel.type === "telegram" && channel.config) {
    if (!channel.config.botToken || typeof channel.config.botToken !== "string") {
      throw validationError("Telegram channel requires botToken in config");
    }
  }

  // WhatsApp-specific validation (future)
  if (channel.type === "whatsapp" && channel.config) {
    // Add WhatsApp validation when implemented
  }
}
