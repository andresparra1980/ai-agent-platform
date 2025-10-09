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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AgentForm, AgentFormData } from "@/components/agents/AgentForm";
import { ArrowLeft, Bot } from "lucide-react";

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
      router.push(`/agents/${result.agentId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create agent");
      setLoading(false);
    }
  };

  const handleCancel = () => {
    router.push("/agents");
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

        <div className="flex items-center gap-3 mb-2">
          <Bot className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">Create New Agent</h1>
        </div>
        <p className="mt-2 text-muted-foreground">
          Set up a new AI agent to handle customer interactions
        </p>
      </div>

      {/* Form */}
      <div className="max-w-3xl">
        <Card>
          <CardHeader>
            <CardTitle>Agent Details</CardTitle>
            <CardDescription>
              Configure your agent&apos;s basic information and behavior
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Card className="mb-6 border-destructive">
                <CardContent className="pt-6">
                  <p className="text-sm text-destructive">{error}</p>
                </CardContent>
              </Card>
            )}

            <AgentForm
              onSubmit={handleSubmit}
              onCancel={handleCancel}
              loading={loading}
              submitLabel="Create Agent"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
