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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loading } from "@/components/ui/loading";
import { ConfigEditor, AgentConfig } from "@/components/agents/ConfigEditor";
import { ArrowLeft, Settings, Trash2, Power, PowerOff, Bot, Zap, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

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

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/agents")}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Agents
        </Button>

        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold tracking-tight">{agent.name}</h1>
              <Badge
                variant={
                  agent.status === "active"
                    ? "default"
                    : agent.status === "draft"
                    ? "secondary"
                    : "outline"
                }
              >
                {agent.status}
              </Badge>
            </div>
            {agent.description && (
              <p className="mt-2 text-muted-foreground">{agent.description}</p>
            )}
            <div className="mt-4 flex items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4" />
                <span className="capitalize">{agent.type}</span>
              </div>
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                <span>Version {agent.currentConfigVersion}</span>
              </div>
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                <span>{agent.metrics.totalConversations} conversations</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {agent.status === "draft" ? (
              <Button
                onClick={handleStatusToggle}
                loading={statusLoading}
                disabled={statusLoading}
              >
                <Power className="mr-2 h-4 w-4" />
                Activate
              </Button>
            ) : agent.status === "active" ? (
              <Button
                variant="outline"
                onClick={handleStatusToggle}
                loading={statusLoading}
                disabled={statusLoading}
              >
                <PowerOff className="mr-2 h-4 w-4" />
                Deactivate
              </Button>
            ) : null}
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <Card className="mb-6 border-destructive">
          <CardContent className="pt-6">
            <p className="text-sm text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Configuration */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Configuration</CardTitle>
              <CardDescription>Manage your agent's behavior and settings</CardDescription>
            </div>
            {!editingConfig && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditingConfig(true)}
              >
                <Settings className="mr-2 h-4 w-4" />
                Edit
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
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
                <h3 className="text-sm font-semibold mb-4">
                  Language & Personality
                </h3>
                <dl className="grid grid-cols-3 gap-4">
                  <div>
                    <dt className="text-sm text-muted-foreground">Language</dt>
                    <dd className="mt-1 text-sm font-medium uppercase">
                      {config.config.language}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted-foreground">Tone</dt>
                    <dd className="mt-1 text-sm font-medium capitalize">
                      {config.config.personality.tone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted-foreground">Verbosity</dt>
                    <dd className="mt-1 text-sm font-medium capitalize">
                      {config.config.personality.verbosity}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* AI Model */}
              <div className="pt-6 border-t">
                <h3 className="text-sm font-semibold mb-4">
                  AI Model Settings
                </h3>
                <dl className="grid grid-cols-3 gap-4">
                  <div>
                    <dt className="text-sm text-muted-foreground">Model</dt>
                    <dd className="mt-1 text-sm font-medium">
                      {config.config.model.modelName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted-foreground">Temperature</dt>
                    <dd className="mt-1 text-sm font-medium">
                      {config.config.model.temperature}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted-foreground">Max Tokens</dt>
                    <dd className="mt-1 text-sm font-medium">
                      {config.config.model.maxTokens}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* System Prompt */}
              {config.config.systemPrompt && (
                <div className="pt-6 border-t">
                  <h3 className="text-sm font-semibold mb-2">
                    System Prompt
                  </h3>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap bg-muted p-4 rounded-md">
                    {config.config.systemPrompt}
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
