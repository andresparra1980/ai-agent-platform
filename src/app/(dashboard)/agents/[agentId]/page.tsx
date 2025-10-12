/**
 * T033: Agent Details Page
 *
 * View and edit agent configuration and settings.
 */

"use client";

import { useQuery, useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { useState, use } from "react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loading } from "@/components/ui/loading";
import { ConfigEditor, AgentConfig } from "@/components/agents/ConfigEditor";
import { ArrowLeft, Settings, Trash2, Power, PowerOff, Bot, MessageSquare } from "lucide-react";

export default function AgentDetailsPage({
  params,
}: {
  params: Promise<{ agentId: string }>;
}) {
  const { agentId } = use(params);
  const router = useRouter();
  const [editingConfig, setEditingConfig] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Query agent data
  const result = useQuery(api.agents.get, { agentId });
  const configHistory = useQuery(api.agents.getConfigHistory, { agentId }); // T070: Config version history
  const updateConfig = useMutation(api.agents.updateConfig);
  const updateStatus = useMutation(api.agents.updateStatus);
  const deleteAgent = useMutation(api.agents.deleteAgent);
  const rollbackConfig = useMutation(api.agents.rollbackConfig); // T071: Rollback functionality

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
        agentId: agentId,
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
        agentId: agentId,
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
        "Are you sure you want to delete this agent? This will set it to inactive and archive all conversations."
      )
    ) {
      return;
    }

    try {
      await deleteAgent({ agentId: agentId });
      // Redirect to correct URL (route groups like (dashboard) don't appear in URL)
      router.push("/agents");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete agent");
    }
  };

  // T071: Handle config rollback
  const handleRollback = async (targetVersion: number) => {
    if (
      !confirm(
        `Are you sure you want to rollback to version ${targetVersion}? This will affect active conversations.`
      )
    ) {
      return;
    }

    try {
      const result = await rollbackConfig({ agentId, targetVersion });
      if (result.affectedConversations > 0) {
        alert(
          `Successfully rolled back to version ${targetVersion}. ${result.affectedConversations} active conversations will use this config.`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to rollback config"
      );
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
            {agent.status === "draft" || agent.status === "inactive" ? (
              <Button
                onClick={handleStatusToggle}
                loading={statusLoading}
                disabled={statusLoading}
              >
                <Power className="mr-2 h-4 w-4" />
                {agent.status === "inactive" ? "Reactivate" : "Activate"}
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
            {agent.status !== "inactive" && (
              <Button variant="destructive" onClick={handleDelete}>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            )}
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
              <CardDescription>Manage your agent&apos;s behavior and settings</CardDescription>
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

      {/* T070: Config Version History */}
      {configHistory && configHistory.history.length > 1 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Configuration History</CardTitle>
            <CardDescription>
              Version history and rollback options
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {configHistory.history.map((version) => (
                <div
                  key={version.version}
                  className={`flex items-center justify-between p-4 rounded-lg border ${
                    version.isCurrent
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200"
                  }`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold">Version {version.version}</h4>
                      {version.isCurrent && (
                        <Badge variant="default">Current</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Created{" "}
                      {new Date(version.createdAt).toLocaleString()}
                      {" by "}
                      {version.createdBy}
                    </p>
                    <div className="mt-2 text-sm">
                      <span className="text-muted-foreground">Model: </span>
                      <span className="font-medium">
                        {version.config.model.modelName}
                      </span>
                      <span className="mx-2 text-muted-foreground">•</span>
                      <span className="text-muted-foreground">Language: </span>
                      <span className="font-medium uppercase">
                        {version.config.language}
                      </span>
                    </div>
                  </div>
                  <div>
                    {!version.isCurrent && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRollback(version.version)}
                      >
                        Rollback
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
