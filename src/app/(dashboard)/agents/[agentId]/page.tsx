/**
 * T033: Agent Details Page
 *
 * View and edit agent configuration and settings.
 */

"use client";

import { useQuery, useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import {
  Button,
  Loading,
  Card,
  CardBody,
  CardHeader,
} from "@/components/ui";
import { ConfigEditor, AgentConfig } from "@/components/agents/ConfigEditor";

export default function AgentDetailsPage({
  params,
}: {
  params: { agentId: string };
}) {
  const router = useRouter();
  const [editingConfig, setEditingConfig] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Query agent data
  const result = useQuery(api.agents.get, { agentId: params.agentId });
  const updateConfig = useMutation(api.agents.updateConfig);
  const updateStatus = useMutation(api.agents.updateStatus);
  const deleteAgent = useMutation(api.agents.deleteAgent);

  const [configLoading, setConfigLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  if (result === undefined) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loading size="lg" text="Loading agent..." />
      </div>
    );
  }

  const { agent, config } = result;

  const handleConfigSave = async (newConfig: Partial<AgentConfig>) => {
    setConfigLoading(true);
    setError(null);

    try {
      await updateConfig({
        agentId: params.agentId,
        config: newConfig,
      });
      setEditingConfig(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update config");
    } finally {
      setConfigLoading(false);
    }
  };

  const handleStatusToggle = async () => {
    setStatusLoading(true);
    setError(null);

    try {
      const newStatus = agent.status === "active" ? "inactive" : "active";
      await updateStatus({
        agentId: params.agentId,
        status: newStatus,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update status"
      );
    } finally {
      setStatusLoading(false);
    }
  };

  const handleDelete = async () => {
    if (
      !confirm(
        "Are you sure you want to delete this agent? This will archive all conversations."
      )
    ) {
      return;
    }

    try {
      await deleteAgent({ agentId: params.agentId });
      router.push("/dashboard/agents");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete agent");
    }
  };

  const statusColors = {
    active: "bg-green-100 text-green-700",
    draft: "bg-yellow-100 text-yellow-700",
    inactive: "bg-gray-100 text-gray-700",
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl font-bold text-gray-900">{agent.name}</h1>
            <span
              className={`px-3 py-1 text-sm font-medium rounded-full ${
                statusColors[agent.status]
              }`}
            >
              {agent.status}
            </span>
          </div>
          {agent.description && (
            <p className="mt-2 text-gray-600">{agent.description}</p>
          )}
          <div className="mt-2 flex items-center space-x-4 text-sm text-gray-500">
            <span>Type: <span className="capitalize">{agent.type}</span></span>
            <span>•</span>
            <span>Version: {agent.currentConfigVersion}</span>
            <span>•</span>
            <span>
              Conversations: {agent.metrics.totalConversations}
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <Button
            variant="secondary"
            onClick={() => router.push("/dashboard/agents")}
          >
            Back to List
          </Button>
          {agent.status === "draft" ? (
            <Button
              onClick={handleStatusToggle}
              loading={statusLoading}
              disabled={statusLoading}
            >
              Activate
            </Button>
          ) : agent.status === "active" ? (
            <Button
              variant="secondary"
              onClick={handleStatusToggle}
              loading={statusLoading}
              disabled={statusLoading}
            >
              Deactivate
            </Button>
          ) : null}
          <Button variant="danger" onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Configuration */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Configuration
            </h2>
            {!editingConfig && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setEditingConfig(true)}
              >
                Edit Configuration
              </Button>
            )}
          </div>
        </CardHeader>
        <CardBody>
          {editingConfig ? (
            <ConfigEditor
              initialConfig={config.config}
              onSave={handleConfigSave}
              onCancel={() => setEditingConfig(false)}
              loading={configLoading}
            />
          ) : (
            <div className="space-y-6">
              {/* Language & Personality */}
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-3">
                  Language & Personality
                </h3>
                <dl className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-sm text-gray-600">Language</dt>
                    <dd className="mt-1 text-sm font-medium text-gray-900 uppercase">
                      {config.config.language}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-600">Tone</dt>
                    <dd className="mt-1 text-sm font-medium text-gray-900 capitalize">
                      {config.config.personality.tone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-600">Verbosity</dt>
                    <dd className="mt-1 text-sm font-medium text-gray-900 capitalize">
                      {config.config.personality.verbosity}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* AI Model */}
              <div className="pt-6 border-t border-gray-200">
                <h3 className="text-sm font-medium text-gray-500 mb-3">
                  AI Model Settings
                </h3>
                <dl className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-sm text-gray-600">Model</dt>
                    <dd className="mt-1 text-sm font-medium text-gray-900">
                      {config.config.model.modelName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-600">Temperature</dt>
                    <dd className="mt-1 text-sm font-medium text-gray-900">
                      {config.config.model.temperature}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-600">Max Tokens</dt>
                    <dd className="mt-1 text-sm font-medium text-gray-900">
                      {config.config.model.maxTokens}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* System Prompt */}
              {config.config.systemPrompt && (
                <div className="pt-6 border-t border-gray-200">
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    System Prompt
                  </h3>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-md">
                    {config.config.systemPrompt}
                  </p>
                </div>
              )}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
