/**
 * T032: ConfigEditor Component
 *
 * Component for editing agent configuration (language, personality, model, etc.)
 */

"use client";

import { useState } from "react";
import { Input, Textarea, Select, Button } from "@/components/ui";

// T069: Import OpenRouter models for model selection
// Note: This is a client component, so we need to define models here
// In production, these could be fetched from a Convex query
const AVAILABLE_MODELS = [
  {
    id: "anthropic/claude-3-opus-20240229",
    name: "Claude 3 Opus",
    provider: "Anthropic",
    description: "Most powerful, best for complex tasks",
    recommended: true,
  },
  {
    id: "anthropic/claude-3-sonnet-20240229",
    name: "Claude 3 Sonnet",
    provider: "Anthropic",
    description: "Balanced performance and cost",
    recommended: true,
  },
  {
    id: "anthropic/claude-3-haiku-20240307",
    name: "Claude 3 Haiku",
    provider: "Anthropic",
    description: "Fastest, most cost-effective",
    recommended: false,
  },
  {
    id: "openai/gpt-4-turbo-preview",
    name: "GPT-4 Turbo",
    provider: "OpenAI",
    description: "Latest GPT-4, large context window",
    recommended: true,
  },
  {
    id: "openai/gpt-4",
    name: "GPT-4",
    provider: "OpenAI",
    description: "Powerful reasoning, creative tasks",
    recommended: false,
  },
  {
    id: "openai/gpt-3.5-turbo",
    name: "GPT-3.5 Turbo",
    provider: "OpenAI",
    description: "Fast and economical",
    recommended: false,
  },
  {
    id: "meta-llama/llama-3-70b-instruct",
    name: "Llama 3 70B",
    provider: "Meta",
    description: "Open source, good performance",
    recommended: false,
  },
  {
    id: "google/gemini-pro",
    name: "Gemini Pro",
    provider: "Google",
    description: "Fast, multimodal capable",
    recommended: false,
  },
  {
    id: "mistralai/mistral-large-latest",
    name: "Mistral Large",
    provider: "Mistral AI",
    description: "Strong European alternative",
    recommended: false,
  },
] as const;

export interface AgentConfig {
  language: string;
  personality: {
    tone: "formal" | "casual";
    verbosity: "concise" | "detailed";
    traits?: string[]; // T068: Personality traits (e.g., "friendly", "professional", "empathetic")
  };
  systemPrompt: string;
  customRules?: string[]; // T066: Custom business rules (e.g., "No refunds without manager approval")
  responseTemplates?: {
    greeting?: string;
    farewell?: string;
    error?: string;
    unavailable?: string;
  }; // T067: Response templates for common scenarios
  model: {
    modelName: string;
    temperature: number;
    maxTokens: number;
  };
  memory: {
    contextWindowSize: number;
    summarization: boolean;
  };
}

interface ConfigEditorProps {
  initialConfig: AgentConfig;
  onSave: (config: Partial<AgentConfig>) => void;
  onCancel?: () => void;
  loading?: boolean;
}

export function ConfigEditor({
  initialConfig,
  onSave,
  onCancel,
  loading = false,
}: ConfigEditorProps) {
  const [config, setConfig] = useState<AgentConfig>(initialConfig);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (config.model.temperature < 0 || config.model.temperature > 2) {
      newErrors.temperature = "Temperature must be between 0 and 2";
    }

    if (config.model.maxTokens < 100 || config.model.maxTokens > 4096) {
      newErrors.maxTokens = "Max tokens must be between 100 and 4096";
    }

    if (
      config.memory.contextWindowSize < 2 ||
      config.memory.contextWindowSize > 50
    ) {
      newErrors.contextWindowSize = "Context window must be between 2 and 50";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSave(config);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Language & Personality */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-gray-900">
          Language & Personality
        </h3>

        <Select
          label="Language"
          value={config.language}
          onChange={(e) => setConfig({ ...config, language: e.target.value })}
          options={[
            { value: "en", label: "English" },
            { value: "es", label: "Spanish" },
            { value: "fr", label: "French" },
            { value: "de", label: "German" },
            { value: "pt", label: "Portuguese" },
          ]}
          disabled={loading}
        />

        <Select
          label="Tone"
          value={config.personality.tone}
          onChange={(e) =>
            setConfig({
              ...config,
              personality: {
                ...config.personality,
                tone: e.target.value as "formal" | "casual",
              },
            })
          }
          options={[
            { value: "formal", label: "Formal" },
            { value: "casual", label: "Casual" },
          ]}
          disabled={loading}
        />

        <Select
          label="Verbosity"
          value={config.personality.verbosity}
          onChange={(e) =>
            setConfig({
              ...config,
              personality: {
                ...config.personality,
                verbosity: e.target.value as "concise" | "detailed",
              },
            })
          }
          options={[
            { value: "concise", label: "Concise" },
            { value: "detailed", label: "Detailed" },
          ]}
          disabled={loading}
        />

        <Textarea
          label="System Prompt"
          value={config.systemPrompt}
          onChange={(e) =>
            setConfig({ ...config, systemPrompt: e.target.value })
          }
          rows={4}
          helperText="Instructions that define the agent's behavior"
          disabled={loading}
        />

        {/* T068: Personality Traits Editor */}
        <div className="w-full">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Personality Traits
          </label>
          <div className="flex flex-wrap gap-2 mb-2">
            {(config.personality.traits || []).map((trait, index) => (
              <span
                key={index}
                className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
              >
                {trait}
                <button
                  type="button"
                  onClick={() => {
                    const newTraits = [...(config.personality.traits || [])];
                    newTraits.splice(index, 1);
                    setConfig({
                      ...config,
                      personality: { ...config.personality, traits: newTraits },
                    });
                  }}
                  className="ml-2 text-blue-600 hover:text-blue-800"
                  disabled={loading}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              type="text"
              placeholder="Add trait (e.g., friendly, empathetic)"
              onKeyPress={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const input = e.currentTarget;
                  const trait = input.value.trim();
                  if (trait) {
                    setConfig({
                      ...config,
                      personality: {
                        ...config.personality,
                        traits: [...(config.personality.traits || []), trait],
                      },
                    });
                    input.value = "";
                  }
                }
              }}
              disabled={loading}
            />
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Press Enter to add personality traits
          </p>
        </div>
      </div>

      {/* T066: Custom Rules Editor */}
      <div className="space-y-4 pt-6 border-t border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">Custom Rules</h3>

        <div className="w-full">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Business Rules
          </label>
          <div className="space-y-2 mb-2">
            {(config.customRules || []).map((rule, index) => (
              <div
                key={index}
                className="flex items-start gap-2 p-3 bg-gray-50 rounded-md"
              >
                <span className="flex-1 text-sm text-gray-900">{rule}</span>
                <button
                  type="button"
                  onClick={() => {
                    const newRules = [...(config.customRules || [])];
                    newRules.splice(index, 1);
                    setConfig({ ...config, customRules: newRules });
                  }}
                  className="text-red-600 hover:text-red-800"
                  disabled={loading}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          <Textarea
            placeholder="Enter a business rule (e.g., 'No refunds without manager approval')"
            rows={2}
            onKeyPress={(e) => {
              if (e.key === "Enter" && e.shiftKey) {
                e.preventDefault();
                const textarea = e.currentTarget;
                const rule = textarea.value.trim();
                if (rule) {
                  setConfig({
                    ...config,
                    customRules: [...(config.customRules || []), rule],
                  });
                  textarea.value = "";
                }
              }
            }}
            disabled={loading}
          />
          <p className="mt-1 text-sm text-gray-500">
            Press Shift+Enter to add a rule
          </p>
        </div>
      </div>

      {/* T067: Response Templates Editor */}
      <div className="space-y-4 pt-6 border-t border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">Response Templates</h3>

        <Textarea
          label="Greeting Template"
          value={config.responseTemplates?.greeting || ""}
          onChange={(e) =>
            setConfig({
              ...config,
              responseTemplates: {
                ...config.responseTemplates,
                greeting: e.target.value,
              },
            })
          }
          rows={2}
          placeholder="e.g., 'Hello! How can I assist you today?'"
          helperText="Template for greeting new customers"
          disabled={loading}
        />

        <Textarea
          label="Farewell Template"
          value={config.responseTemplates?.farewell || ""}
          onChange={(e) =>
            setConfig({
              ...config,
              responseTemplates: {
                ...config.responseTemplates,
                farewell: e.target.value,
              },
            })
          }
          rows={2}
          placeholder="e.g., 'Thank you for contacting us. Have a great day!'"
          helperText="Template for ending conversations"
          disabled={loading}
        />

        <Textarea
          label="Error Template"
          value={config.responseTemplates?.error || ""}
          onChange={(e) =>
            setConfig({
              ...config,
              responseTemplates: {
                ...config.responseTemplates,
                error: e.target.value,
              },
            })
          }
          rows={2}
          placeholder="e.g., 'I apologize, but I encountered an error. Please try again.'"
          helperText="Template for error situations"
          disabled={loading}
        />

        <Textarea
          label="Unavailable Template"
          value={config.responseTemplates?.unavailable || ""}
          onChange={(e) =>
            setConfig({
              ...config,
              responseTemplates: {
                ...config.responseTemplates,
                unavailable: e.target.value,
              },
            })
          }
          rows={2}
          placeholder="e.g., 'I'm currently unavailable. Please contact us at support@example.com'"
          helperText="Template when agent is unavailable"
          disabled={loading}
        />
      </div>

      {/* AI Model Settings */}
      <div className="space-y-4 pt-6 border-t border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">AI Model Settings</h3>

        {/* T069: Enhanced model selection with OpenRouter models */}
        <div className="w-full">
          <label
            htmlFor="model"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            AI Model
          </label>
          <select
            id="model"
            value={config.model.modelName}
            onChange={(e) =>
              setConfig({
                ...config,
                model: { ...config.model, modelName: e.target.value },
              })
            }
            disabled={loading}
            className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
          >
            <optgroup label="Recommended">
              {AVAILABLE_MODELS.filter((m) => m.recommended).map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name} ({model.provider}) - {model.description}
                </option>
              ))}
            </optgroup>
            <optgroup label="Other Models">
              {AVAILABLE_MODELS.filter((m) => !m.recommended).map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name} ({model.provider}) - {model.description}
                </option>
              ))}
            </optgroup>
          </select>
          <p className="mt-1 text-sm text-gray-500">
            Choose the AI model for your agent (via OpenRouter)
          </p>
        </div>

        <div className="w-full">
          <label
            htmlFor="temperature"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Temperature
          </label>
          <Input
            id="temperature"
            type="number"
            step="0.1"
            min="0"
            max="2"
            value={config.model.temperature}
            onChange={(e) =>
              setConfig({
                ...config,
                model: {
                  ...config.model,
                  temperature: parseFloat(e.target.value),
                },
              })
            }
            disabled={loading}
            aria-invalid={!!errors.temperature}
            className={errors.temperature ? "border-red-500 focus-visible:ring-red-500" : ""}
          />
          {errors.temperature ? (
            <p className="mt-1 text-sm text-red-600">{errors.temperature}</p>
          ) : (
            <p className="mt-1 text-sm text-gray-500">Higher = more creative, Lower = more focused (0-2)</p>
          )}
        </div>

        <div className="w-full">
          <label
            htmlFor="maxTokens"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Max Tokens
          </label>
          <Input
            id="maxTokens"
            type="number"
            min="100"
            max="4096"
            value={config.model.maxTokens}
            onChange={(e) =>
              setConfig({
                ...config,
                model: {
                  ...config.model,
                  maxTokens: parseInt(e.target.value),
                },
              })
            }
            disabled={loading}
            aria-invalid={!!errors.maxTokens}
            className={errors.maxTokens ? "border-red-500 focus-visible:ring-red-500" : ""}
          />
          {errors.maxTokens ? (
            <p className="mt-1 text-sm text-red-600">{errors.maxTokens}</p>
          ) : (
            <p className="mt-1 text-sm text-gray-500">Maximum length of responses (100-4096)</p>
          )}
        </div>
      </div>

      {/* Memory Settings */}
      <div className="space-y-4 pt-6 border-t border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">Memory Settings</h3>

        <div className="w-full">
          <label
            htmlFor="contextWindowSize"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Context Window Size
          </label>
          <Input
            id="contextWindowSize"
            type="number"
            min="2"
            max="50"
            value={config.memory.contextWindowSize}
            onChange={(e) =>
              setConfig({
                ...config,
                memory: {
                  ...config.memory,
                  contextWindowSize: parseInt(e.target.value),
                },
              })
            }
            disabled={loading}
            aria-invalid={!!errors.contextWindowSize}
            className={errors.contextWindowSize ? "border-red-500 focus-visible:ring-red-500" : ""}
          />
          {errors.contextWindowSize ? (
            <p className="mt-1 text-sm text-red-600">{errors.contextWindowSize}</p>
          ) : (
            <p className="mt-1 text-sm text-gray-500">Number of previous messages to remember (2-50)</p>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
        {onCancel && (
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" loading={loading} disabled={loading}>
          Save Configuration
        </Button>
      </div>
    </form>
  );
}
