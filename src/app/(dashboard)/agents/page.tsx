/**
 * T028: Agent List Page
 *
 * Displays all agents for the organization with filter and create options.
 */

"use client";

import { useQuery, useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loading } from "@/components/ui/loading";
import { Plus, Bot, MessageSquare, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AgentsPage() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<
    "draft" | "active" | "inactive" | undefined
  >(undefined);
  const [isOnboarding, setIsOnboarding] = useState(false);

  // Ensure user is onboarded
  const getOrCreateUser = useMutation(api.users.getOrCreateUser);
  const currentUser = useQuery(api.users.getCurrentUser);

  useEffect(() => {
    if (currentUser === null && !isOnboarding) {
      // User not found, trigger onboarding
      setIsOnboarding(true);
      getOrCreateUser().then(() => {
        setIsOnboarding(false);
      });
    }
  }, [currentUser, getOrCreateUser, isOnboarding]);

  // Query agents from Convex - only when user exists
  const result = useQuery(
    api.agents.list,
    currentUser ? { status: statusFilter } : "skip"
  );

  // Show loading during onboarding or initial load
  if (currentUser === undefined || currentUser === null || isOnboarding) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loading size="lg" text={isOnboarding ? "Setting up your account..." : "Loading..."} />
      </div>
    );
  }

  if (result === undefined) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loading size="lg" text="Loading agents..." />
      </div>
    );
  }

  const agents = result.agents;

  return (
    <div>
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Agents</h1>
          <p className="mt-2 text-muted-foreground">
            Manage your AI agents and their configurations
          </p>
        </div>
        <Button onClick={() => router.push("/agents/new")}>
          <Plus className="mr-2 h-4 w-4" />
          Create Agent
        </Button>
      </div>

      {/* Filters */}
      <div className="mb-6 flex items-center gap-2">
        <span className="text-sm font-medium mr-2">Filter:</span>
        <Button
          variant={statusFilter === undefined ? "default" : "outline"}
          size="sm"
          onClick={() => setStatusFilter(undefined)}
        >
          All
        </Button>
        <Button
          variant={statusFilter === "active" ? "default" : "outline"}
          size="sm"
          onClick={() => setStatusFilter("active")}
        >
          Active
        </Button>
        <Button
          variant={statusFilter === "draft" ? "default" : "outline"}
          size="sm"
          onClick={() => setStatusFilter("draft")}
        >
          Draft
        </Button>
        <Button
          variant={statusFilter === "inactive" ? "default" : "outline"}
          size="sm"
          onClick={() => setStatusFilter("inactive")}
        >
          Inactive
        </Button>
      </div>

      {/* Agent List */}
      {agents.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <Bot className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
              <CardTitle className="mb-2">No agents yet</CardTitle>
              <CardDescription className="mb-6">
                Get started by creating your first AI agent
              </CardDescription>
              <Button onClick={() => router.push("/agents/new")}>
                <Plus className="mr-2 h-4 w-4" />
                Create Your First Agent
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {agents.map((agent) => (
            <Card
              key={agent._id}
              className="cursor-pointer hover:shadow-lg transition-all hover:border-primary/50"
              onClick={() => router.push(`/agents/${agent.agentId}`)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-xl mb-1">{agent.name}</CardTitle>
                    {agent.description && (
                      <CardDescription className="line-clamp-2">
                        {agent.description}
                      </CardDescription>
                    )}
                  </div>
                  <Badge
                    variant={
                      agent.status === "active"
                        ? "default"
                        : agent.status === "draft"
                        ? "secondary"
                        : "outline"
                    }
                    className="ml-2"
                  >
                    {agent.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center text-muted-foreground">
                    <Bot className="mr-2 h-4 w-4" />
                    <span className="capitalize">{agent.type}</span>
                  </div>
                  <div className="flex items-center text-muted-foreground">
                    <MessageSquare className="mr-2 h-4 w-4" />
                    <span>{agent.metrics.totalConversations} conversations</span>
                  </div>
                  {agent.metrics.avgResponseTime > 0 && (
                    <div className="flex items-center text-muted-foreground">
                      <Zap className="mr-2 h-4 w-4" />
                      <span>{agent.metrics.avgResponseTime}ms avg</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
