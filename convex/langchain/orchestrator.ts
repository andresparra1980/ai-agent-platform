/**
 * LangChain AI Orchestrator
 *
 * T050: Orchestrates AI model calls using LangChain and OpenRouter.
 * Manages conversation context, applies agent configuration, and generates responses.
 *
 * Phase 5: User Story 2 - AI Response Generation
 */

import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, AIMessage, SystemMessage } from "@langchain/core/messages";

/**
 * Configuration for AI model calls
 * T074, T075: Enhanced with custom rules and response templates
 */
export interface OrchestratorConfig {
  modelName: string; // OpenRouter format: "openai/gpt-4", "anthropic/claude-3-sonnet"
  temperature: number; // 0.0-1.0
  maxTokens: number; // Max response tokens
  systemPrompt: string; // Base system prompt
  language: string; // Response language (ISO code)
  personality: {
    tone: "formal" | "casual";
    verbosity: "concise" | "detailed";
    traits?: string[]; // T074: Custom personality traits (e.g., "friendly", "empathetic")
  };
  customRules?: string[]; // T074: Simple custom rules (e.g., "No refunds without manager approval")
  rules?: Array<{
    type: string;
    value: string;
    enabled: boolean;
    timeRestriction?: {
      startHour: number;
      endHour: number;
      timezone?: string;
      daysOfWeek?: number[];
    };
  }>;
  responseTemplates?: {
    greeting?: string;
    farewell?: string;
    error?: string; // T075: Error template
    unavailable?: string; // T075: Unavailable template
    fallback?: string;
  };
}

/**
 * Message type for conversation history
 */
export interface ConversationMessage {
  sender: "user" | "agent";
  content: string;
  timestamp: number;
}

/**
 * Result of AI generation
 */
export interface GenerationResult {
  response: string;
  promptTokens: number;
  completionTokens: number;
  latency: number;
  langsmithTraceId?: string;
  modelUsed: string;
}

/**
 * Generate AI response using LangChain and OpenRouter
 *
 * @param config - Agent configuration for this conversation
 * @param conversationHistory - Recent messages for context
 * @param latestUserMessage - The new user message to respond to
 * @param externalCallbacks - Optional callbacks (e.g., for LangSmith tracing from Node.js runtime)
 * @returns Generation result with response and metadata
 */
export async function generateResponse(
  config: OrchestratorConfig,
  conversationHistory: ConversationMessage[],
  latestUserMessage: string,
  externalCallbacks?: any[]
): Promise<GenerationResult> {
  const startTime = Date.now();

  try {
    // Allow OPENAI_MODEL env variable to override agent config for testing
    const modelName = process.env.OPENAI_MODEL || config.modelName;

    // T057: Initialize ChatOpenAI with OpenRouter configuration
    const llm = new ChatOpenAI({
      modelName,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      openAIApiKey: process.env.OPENROUTER_API_KEY,
      configuration: {
        baseURL: "https://openrouter.ai/api/v1",
        defaultHeaders: {
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
          "X-Title": "AI Agent Platform",
        },
      },
    });

    // Build system prompt with agent configuration
    const systemPrompt = buildSystemPrompt(config);

    // Convert conversation history to LangChain messages
    const messages = [
      new SystemMessage(systemPrompt),
      ...conversationHistory.map((msg) =>
        msg.sender === "user"
          ? new HumanMessage(msg.content)
          : new AIMessage(msg.content)
      ),
      new HumanMessage(latestUserMessage),
    ];

    // T057: Use external callbacks if provided (e.g., LangSmith tracing from Node.js runtime)
    // External callbacks should be constructed by the caller in Node.js runtime
    const callbacks = externalCallbacks || undefined;

    // Generate response with LangChain
    const response = await llm.invoke(messages, { callbacks });

    const latency = Date.now() - startTime;

    // Extract token usage from response metadata
    const promptTokens = (response as any).response_metadata?.usage?.prompt_tokens || 0;
    const completionTokens = (response as any).response_metadata?.usage?.completion_tokens || 0;

    // Extract trace ID from run collector in callbacks (if present)
    let traceId = undefined;
    if (externalCallbacks && externalCallbacks.length > 0) {
      const runCollector = externalCallbacks.find((cb: any) => cb.tracedRuns !== undefined);
      if (runCollector && runCollector.tracedRuns) {
        const runs = runCollector.tracedRuns;
        traceId = runs.length > 0 ? runs[0].id : undefined;
        if (traceId) {
          console.log(`LangSmith trace ID: ${traceId}`);
        }
      }
    }

    return {
      response: response.content as string,
      promptTokens,
      completionTokens,
      latency,
      modelUsed: modelName,
      langsmithTraceId: traceId, // LangSmith trace ID for observability (only when callbacks provided)
    };
  } catch (error) {
    console.error("LangChain orchestration error:", error);

    // T075: Use error template if available, otherwise fallback
    const fallbackResponse =
      config.responseTemplates?.error ||
      config.responseTemplates?.fallback ||
      "I'm sorry, I'm having trouble processing your request right now. Please try again.";

    return {
      response: fallbackResponse,
      promptTokens: 0,
      completionTokens: 0,
      latency: Date.now() - startTime,
      modelUsed: "fallback",
    };
  }
}

/**
 * T075: Get appropriate response template based on context
 */
export function getResponseTemplate(
  config: OrchestratorConfig,
  templateType: "greeting" | "farewell" | "error" | "unavailable"
): string | undefined {
  return config.responseTemplates?.[templateType];
}

/**
 * T074, T075: Build system prompt from agent configuration
 *
 * Combines base system prompt with personality traits, rules, and language settings
 */
function buildSystemPrompt(config: OrchestratorConfig): string {
  const parts: string[] = [];

  // Base system prompt
  parts.push(config.systemPrompt);

  // Language instruction
  parts.push(`\nYou MUST respond in ${config.language} language.`);

  // T074: Personality traits
  if (config.personality.tone === "formal") {
    parts.push("Use a formal, professional tone in your responses.");
  } else {
    parts.push("Use a casual, friendly tone in your responses.");
  }

  if (config.personality.verbosity === "concise") {
    parts.push("Keep your responses brief and to the point.");
  } else {
    parts.push("Provide detailed, thorough responses.");
  }

  // T074: Apply custom personality traits
  if (config.personality.traits && config.personality.traits.length > 0) {
    parts.push("\nPersonality traits to embody:");
    config.personality.traits.forEach((trait) => {
      parts.push(`- ${trait}`);
    });
  }

  // T074: Apply simple custom rules
  if (config.customRules && config.customRules.length > 0) {
    parts.push("\nBusiness rules you must follow:");
    config.customRules.forEach((rule) => {
      parts.push(`- ${rule}`);
    });
  }

  // T074: Apply advanced business rules (with time restrictions)
  if (config.rules && config.rules.length > 0) {
    const enabledRules = config.rules.filter((rule) => rule.enabled);

    if (enabledRules.length > 0) {
      parts.push("\nAdditional constraints:");
      enabledRules.forEach((rule) => {
        parts.push(`- ${rule.value}`);

        // Add time restriction info if present
        if (rule.timeRestriction) {
          const { startHour, endHour, daysOfWeek } = rule.timeRestriction;
          let timeInfo = `  (Active hours: ${startHour}:00-${endHour}:00`;
          if (daysOfWeek) {
            const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
            const dayNames = daysOfWeek.map(d => days[d]).join(", ");
            timeInfo += ` on ${dayNames}`;
          }
          timeInfo += ")";
          parts.push(timeInfo);
        }
      });
    }
  }

  // T075: Add response template instructions
  if (config.responseTemplates) {
    if (config.responseTemplates.greeting) {
      parts.push(`\nWhen greeting new users, use this template: "${config.responseTemplates.greeting}"`);
    }
    if (config.responseTemplates.farewell) {
      parts.push(`When ending conversations, use this template: "${config.responseTemplates.farewell}"`);
    }
  }

  // Telegram Markdown formatting rules to prevent parsing errors
  parts.push(`\n\nFORMATTING RULES FOR TELEGRAM:
- Use *bold* for emphasis (ALWAYS close with *)
- Use _italic_ for emphasis (ALWAYS close with _)
- Use \`code\` for technical terms (ALWAYS close with \`)
- Use [text](url) for links (ensure URL is properly formatted)
- NEVER leave formatting markers unclosed (e.g., *text without closing * causes errors)
- If you're unsure whether formatting will work correctly, prefer plain text
- Avoid using special characters like _, *, [, ], (, ), ~, \`, >, #, +, -, =, |, {, }, ., ! unless part of valid formatting`);

  return parts.join("\n");
}

/**
 * Validate and normalize model name for OpenRouter
 *
 * Ensures model name is in correct format: "provider/model-name"
 */
export function normalizeModelName(modelName: string): string {
  // If already in provider/model format, return as-is
  if (modelName.includes("/")) {
    return modelName;
  }

  // Default to OpenAI GPT-4 if no format specified
  return `openai/${modelName}`;
}
