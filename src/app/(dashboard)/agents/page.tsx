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
import { Button, Loading, Card, CardBody, CardHeader } from "@/components/ui";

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
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Agents</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage your AI agents and their configurations
          </p>
        </div>
        <Button onClick={() => router.push("/agents/new")}>
          Create Agent
        </Button>
      </div>

      {/* Filters */}
      <div className="mb-6 flex items-center space-x-2">
        <span className="text-sm font-medium text-gray-700">Filter:</span>
        <button
          onClick={() => setStatusFilter(undefined)}
          className={`px-3 py-1 text-sm rounded-md ${
            statusFilter === undefined
              ? "bg-blue-100 text-blue-700"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          All
        </button>
        <button
          onClick={() => setStatusFilter("active")}
          className={`px-3 py-1 text-sm rounded-md ${
            statusFilter === "active"
              ? "bg-blue-100 text-blue-700"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          Active
        </button>
        <button
          onClick={() => setStatusFilter("draft")}
          className={`px-3 py-1 text-sm rounded-md ${
            statusFilter === "draft"
              ? "bg-blue-100 text-blue-700"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          Draft
        </button>
        <button
          onClick={() => setStatusFilter("inactive")}
          className={`px-3 py-1 text-sm rounded-md ${
            statusFilter === "inactive"
              ? "bg-blue-100 text-blue-700"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          Inactive
        </button>
      </div>

      {/* Agent List */}
      {agents.length === 0 ? (
        <Card>
          <CardBody>
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🤖</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No agents yet
              </h3>
              <p className="text-gray-600 mb-6">
                Get started by creating your first AI agent
              </p>
              <Button onClick={() => router.push("/agents/new")}>
                Create Your First Agent
              </Button>
            </div>
          </CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {agents.map((agent) => (
            <Card
              key={agent._id}
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() =>
                router.push(`/agents/${agent.agentId}`)
              }
            >
              <CardBody>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {agent.name}
                    </h3>
                    {agent.description && (
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {agent.description}
                      </p>
                    )}
                  </div>
                  <span
                    className={`ml-2 px-2 py-1 text-xs font-medium rounded-full ${
                      agent.status === "active"
                        ? "bg-green-100 text-green-700"
                        : agent.status === "draft"
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {agent.status}
                  </span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center text-gray-600">
                    <span className="font-medium mr-2">Type:</span>
                    <span className="capitalize">{agent.type}</span>
                  </div>
                  <div className="flex items-center text-gray-600">
                    <span className="font-medium mr-2">Conversations:</span>
                    <span>{agent.metrics.totalConversations}</span>
                  </div>
                  {agent.metrics.avgResponseTime > 0 && (
                    <div className="flex items-center text-gray-600">
                      <span className="font-medium mr-2">Avg Response:</span>
                      <span>{agent.metrics.avgResponseTime}ms</span>
                    </div>
                  )}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
