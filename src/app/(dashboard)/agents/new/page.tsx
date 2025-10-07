/**
 * T029: New Agent Form Page
 *
 * Page for creating a new agent.
 */

"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { Card, CardBody, CardHeader } from "@/components/ui";
import { AgentForm, AgentFormData } from "@/components/agents/AgentForm";

export default function NewAgentPage() {
  const router = useRouter();
  const createAgent = useMutation(api.agents.create);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (data: AgentFormData) => {
    setLoading(true);
    setError(null);

    try {
      const result = await createAgent({
        name: data.name,
        description: data.description,
        type: data.type,
        initialConfig: data.initialConfig,
      });

      // Redirect to agent details page
      router.push(`/dashboard/agents/${result.agentId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create agent");
      setLoading(false);
    }
  };

  const handleCancel = () => {
    router.push("/dashboard/agents");
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Create New Agent</h1>
        <p className="mt-1 text-sm text-gray-600">
          Set up a new AI agent to handle customer interactions
        </p>
      </div>

      {/* Form */}
      <div className="max-w-2xl">
        <Card>
          <CardBody>
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <AgentForm
              onSubmit={handleSubmit}
              onCancel={handleCancel}
              loading={loading}
              submitLabel="Create Agent"
            />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
