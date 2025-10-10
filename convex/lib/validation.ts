/**
 * T034, T072, T073: Validation Utilities
 *
 * Additional validation functions for agent creation and configuration.
 * Includes business rules validation and Zod schema validation.
 */

import { validationError, validateStringLength, validateNumberRange } from "./errors";
import { z } from "zod";

// ============================================================================
// T073: ZOD SCHEMA DEFINITIONS
// ============================================================================

/**
 * Zod schema for personality configuration
 */
export const PersonalitySchema = z.object({
  tone: z.enum(["formal", "casual"]),
  verbosity: z.enum(["concise", "detailed"]),
  traits: z.array(z.string().min(1).max(50)).optional(),
});

/**
 * Zod schema for model configuration
 */
export const ModelSchema = z.object({
  modelName: z.enum([
    "anthropic/claude-3-opus-20240229",
    "anthropic/claude-3-sonnet-20240229",
    "anthropic/claude-3-haiku-20240307",
    "openai/gpt-4-turbo-preview",
    "openai/gpt-4",
    "openai/gpt-3.5-turbo",
    "meta-llama/llama-3-70b-instruct",
    "google/gemini-pro",
    "mistralai/mistral-large-latest",
  ]),
  temperature: z.number().min(0.0).max(2.0),
  maxTokens: z.number().int().min(100).max(4096),
});

/**
 * Zod schema for memory configuration
 */
export const MemorySchema = z.object({
  contextWindowSize: z.number().int().min(2).max(50),
  summarization: z.boolean(),
});

/**
 * T072: Zod schema for business rule with time restrictions
 */
export const BusinessRuleSchema = z.object({
  type: z.enum(["time_restriction", "action_limit", "content_filter", "custom"]),
  value: z.string().min(1).max(1000),
  enabled: z.boolean(),
  timeRestriction: z.optional(z.object({
    startHour: z.number().int().min(0).max(23),
    endHour: z.number().int().min(0).max(23),
    timezone: z.string().default("UTC"),
    daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(), // 0=Sunday, 6=Saturday
  })),
});

/**
 * Zod schema for response templates
 */
export const ResponseTemplatesSchema = z.object({
  greeting: z.string().min(1).max(1000).optional(),
  farewell: z.string().min(1).max(1000).optional(),
  error: z.string().min(1).max(1000).optional(),
  unavailable: z.string().min(1).max(1000).optional(),
});

/**
 * T073: Complete agent configuration schema with Zod
 */
export const AgentConfigSchema = z.object({
  language: z.enum(["en", "es", "fr", "de", "pt", "it", "nl", "pl", "ru", "zh", "ja", "ko"]),
  personality: PersonalitySchema,
  systemPrompt: z.string().min(1).max(5000),
  customRules: z.array(z.string().min(1).max(1000)).optional(),
  rules: z.array(BusinessRuleSchema).optional(),
  responseTemplates: ResponseTemplatesSchema.optional(),
  allowedActions: z.array(z.enum([
    "answer_questions",
    "take_orders",
    "schedule_appointments",
    "provide_support",
    "collect_feedback",
  ])),
  model: ModelSchema,
  memory: MemorySchema,
});

/**
 * T073: Validate agent config using Zod schema
 */
export function validateAgentConfigWithZod(config: unknown): z.infer<typeof AgentConfigSchema> {
  try {
    return AgentConfigSchema.parse(config);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err: z.ZodIssue) =>
        `${err.path.join('.')}: ${err.message}`
      ).join("; ");
      throw validationError(`Config validation failed: ${errorMessages}`);
    }
    throw error;
  }
}

// ============================================================================
// T072: BUSINESS RULES VALIDATION
// ============================================================================

/**
 * T072: Validate business rules including time restrictions
 */
export function validateBusinessRules(rules: any[]): void {
  if (!Array.isArray(rules)) {
    throw validationError("Business rules must be an array");
  }

  for (const rule of rules) {
    // Validate using Zod schema
    try {
      BusinessRuleSchema.parse(rule);
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw validationError(`Invalid business rule: ${error.issues[0].message}`);
      }
      throw error;
    }

    // Additional time restriction validation
    if (rule.timeRestriction) {
      validateTimeRestriction(rule.timeRestriction);
    }
  }
}

/**
 * T072: Validate time restriction configuration
 */
export function validateTimeRestriction(timeRestriction: any): void {
  const { startHour, endHour, daysOfWeek } = timeRestriction;

  // Validate hours
  if (startHour < 0 || startHour > 23) {
    throw validationError("startHour must be between 0 and 23");
  }

  if (endHour < 0 || endHour > 23) {
    throw validationError("endHour must be between 0 and 23");
  }

  // Validate days of week if provided
  if (daysOfWeek) {
    if (!Array.isArray(daysOfWeek)) {
      throw validationError("daysOfWeek must be an array");
    }

    for (const day of daysOfWeek) {
      if (!Number.isInteger(day) || day < 0 || day > 6) {
        throw validationError("daysOfWeek must contain integers from 0 (Sunday) to 6 (Saturday)");
      }
    }

    if (daysOfWeek.length === 0) {
      throw validationError("daysOfWeek must contain at least one day");
    }
  }
}

/**
 * T072: Check if current time is within allowed business hours
 */
export function isWithinBusinessHours(
  timeRestriction: {
    startHour: number;
    endHour: number;
    timezone?: string;
    daysOfWeek?: number[];
  },
  currentTime: Date = new Date()
): boolean {
  const { startHour, endHour, daysOfWeek } = timeRestriction;

  const currentHour = currentTime.getHours();
  const currentDay = currentTime.getDay(); // 0=Sunday, 6=Saturday

  // Check day of week if specified
  if (daysOfWeek && !daysOfWeek.includes(currentDay)) {
    return false;
  }

  // Check hour range
  if (startHour <= endHour) {
    // Normal range (e.g., 9-17 for 9am-5pm)
    return currentHour >= startHour && currentHour < endHour;
  } else {
    // Overnight range (e.g., 22-6 for 10pm-6am)
    return currentHour >= startHour || currentHour < endHour;
  }
}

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
