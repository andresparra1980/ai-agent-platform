/**
 * T032: ConfigEditor Component
 *
 * Component for editing agent configuration (language, personality, model, etc.)
 */

"use client";

import { useState } from "react";
import { Input, Textarea, Select, Button } from "@/components/ui";

export interface AgentConfig {
  language: string;
  personality: {
    tone: "formal" | "casual";
    verbosity: "concise" | "detailed";
  };
  systemPrompt: string;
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
      </div>

      {/* AI Model Settings */}
      <div className="space-y-4 pt-6 border-t border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">AI Model Settings</h3>

        <Select
          label="Model"
          value={config.model.modelName}
          onChange={(e) =>
            setConfig({
              ...config,
              model: { ...config.model, modelName: e.target.value },
            })
          }
          options={[
            {
              value: "anthropic/claude-3-sonnet-20240229",
              label: "Claude 3 Sonnet (Recommended)",
            },
            {
              value: "anthropic/claude-3-opus-20240229",
              label: "Claude 3 Opus (Most Powerful)",
            },
            {
              value: "anthropic/claude-3-haiku-20240307",
              label: "Claude 3 Haiku (Fastest)",
            },
            {
              value: "openai/gpt-4-turbo-preview",
              label: "GPT-4 Turbo",
            },
            { value: "openai/gpt-3.5-turbo", label: "GPT-3.5 Turbo" },
          ]}
          disabled={loading}
        />

        <Input
          label="Temperature"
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
          error={errors.temperature}
          helperText="Higher = more creative, Lower = more focused (0-2)"
          disabled={loading}
        />

        <Input
          label="Max Tokens"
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
          error={errors.maxTokens}
          helperText="Maximum length of responses (100-4096)"
          disabled={loading}
        />
      </div>

      {/* Memory Settings */}
      <div className="space-y-4 pt-6 border-t border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">Memory Settings</h3>

        <Input
          label="Context Window Size"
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
          error={errors.contextWindowSize}
          helperText="Number of previous messages to remember (2-50)"
          disabled={loading}
        />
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
