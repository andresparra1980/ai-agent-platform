/**
 * T030: AgentForm Component
 *
 * Form for creating/editing agent basic info and initial configuration.
 */

"use client";

import { useState } from "react";
import { Input, Textarea, Select, Button } from "@/components/ui";

export interface AgentFormData {
  name: string;
  description?: string;
  type: "support" | "sales" | "orders" | "general";
  initialConfig: {
    language: string;
    personality: {
      tone: "formal" | "casual";
      verbosity: "concise" | "detailed";
    };
    systemPrompt?: string;
  };
}

interface AgentFormProps {
  initialData?: Partial<AgentFormData>;
  onSubmit: (data: AgentFormData) => void;
  onCancel?: () => void;
  loading?: boolean;
  submitLabel?: string;
}

export function AgentForm({
  initialData,
  onSubmit,
  onCancel,
  loading = false,
  submitLabel = "Create Agent",
}: AgentFormProps) {
  const [formData, setFormData] = useState<AgentFormData>({
    name: initialData?.name || "",
    description: initialData?.description || "",
    type: initialData?.type || "support",
    initialConfig: {
      language: initialData?.initialConfig?.language || "en",
      personality: {
        tone: initialData?.initialConfig?.personality?.tone || "casual",
        verbosity:
          initialData?.initialConfig?.personality?.verbosity || "concise",
      },
      systemPrompt: initialData?.initialConfig?.systemPrompt || "",
    },
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Agent name is required";
    } else if (formData.name.length < 1 || formData.name.length > 100) {
      newErrors.name = "Agent name must be between 1 and 100 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(formData);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Info */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-gray-900">Basic Information</h3>

        <div className="w-full">
          <label
            htmlFor="agent-name"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Agent Name
          </label>
          <Input
            id="agent-name"
            value={formData.name}
            onChange={(e) =>
              setFormData({ ...formData, name: e.target.value })
            }
            placeholder="e.g., Customer Support Bot"
            required
            disabled={loading}
            aria-invalid={!!errors.name}
            className={errors.name ? "border-red-500 focus-visible:ring-red-500" : ""}
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name}</p>
          )}
        </div>

        <Textarea
          label="Description"
          value={formData.description}
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
          placeholder="Describe what this agent does..."
          rows={3}
          helperText="Optional: Help your team understand this agent's purpose"
          disabled={loading}
        />

        <Select
          label="Agent Type"
          value={formData.type}
          onChange={(e) =>
            setFormData({
              ...formData,
              type: e.target.value as AgentFormData["type"],
            })
          }
          options={[
            { value: "support", label: "Customer Support" },
            { value: "sales", label: "Sales" },
            { value: "orders", label: "Order Management" },
            { value: "general", label: "General Purpose" },
          ]}
          required
          disabled={loading}
        />
      </div>

      {/* Configuration */}
      <div className="space-y-4 pt-6 border-t border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">Configuration</h3>

        <Select
          label="Language"
          value={formData.initialConfig.language}
          onChange={(e) =>
            setFormData({
              ...formData,
              initialConfig: {
                ...formData.initialConfig,
                language: e.target.value,
              },
            })
          }
          options={[
            { value: "en", label: "English" },
            { value: "es", label: "Spanish" },
            { value: "fr", label: "French" },
            { value: "de", label: "German" },
            { value: "pt", label: "Portuguese" },
          ]}
          required
          disabled={loading}
        />

        <Select
          label="Tone"
          value={formData.initialConfig.personality.tone}
          onChange={(e) =>
            setFormData({
              ...formData,
              initialConfig: {
                ...formData.initialConfig,
                personality: {
                  ...formData.initialConfig.personality,
                  tone: e.target.value as "formal" | "casual",
                },
              },
            })
          }
          options={[
            { value: "formal", label: "Formal" },
            { value: "casual", label: "Casual" },
          ]}
          helperText="How should the agent communicate?"
          required
          disabled={loading}
        />

        <Select
          label="Verbosity"
          value={formData.initialConfig.personality.verbosity}
          onChange={(e) =>
            setFormData({
              ...formData,
              initialConfig: {
                ...formData.initialConfig,
                personality: {
                  ...formData.initialConfig.personality,
                  verbosity: e.target.value as "concise" | "detailed",
                },
              },
            })
          }
          options={[
            { value: "concise", label: "Concise" },
            { value: "detailed", label: "Detailed" },
          ]}
          helperText="Response length preference"
          required
          disabled={loading}
        />

        <Textarea
          label="System Prompt"
          value={formData.initialConfig.systemPrompt}
          onChange={(e) =>
            setFormData({
              ...formData,
              initialConfig: {
                ...formData.initialConfig,
                systemPrompt: e.target.value,
              },
            })
          }
          placeholder="Optional: Custom instructions for the agent..."
          rows={4}
          helperText="Leave blank to use default prompt based on agent type and language"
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
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
