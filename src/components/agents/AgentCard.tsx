/**
 * T031: AgentCard Component
 *
 * Card component for displaying agent summary in list views.
 */

"use client";

import { Card, CardBody } from "@/components/ui";

interface Agent {
  _id: string;
  agentId: string;
  name: string;
  description?: string;
  type: "support" | "sales" | "orders" | "general";
  status: "draft" | "active" | "inactive";
  metrics: {
    totalConversations: number;
    avgResponseTime: number;
    lastConversationAt?: number;
  };
  createdAt: number;
}

interface AgentCardProps {
  agent: Agent;
  onClick?: () => void;
}

export function AgentCard({ agent, onClick }: AgentCardProps) {
  const statusColors = {
    active: "bg-green-100 text-green-700",
    draft: "bg-yellow-100 text-yellow-700",
    inactive: "bg-gray-100 text-gray-700",
  };

  const typeIcons = {
    support: "🆘",
    sales: "💼",
    orders: "📦",
    general: "💬",
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString();
  };

  return (
    <Card
      className={`${onClick ? "cursor-pointer hover:shadow-lg transition-shadow" : ""}`}
      onClick={onClick}
    >
      <CardBody>
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-start flex-1">
            <span className="text-2xl mr-3">{typeIcons[agent.type]}</span>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-gray-900 mb-1 truncate">
                {agent.name}
              </h3>
              {agent.description && (
                <p className="text-sm text-gray-600 line-clamp-2">
                  {agent.description}
                </p>
              )}
            </div>
          </div>
          <span
            className={`ml-2 px-2 py-1 text-xs font-medium rounded-full whitespace-nowrap ${
              statusColors[agent.status]
            }`}
          >
            {agent.status}
          </span>
        </div>

        {/* Metrics */}
        <div className="space-y-2 text-sm border-t border-gray-100 pt-3 mt-3">
          <div className="flex items-center justify-between text-gray-600">
            <span>Type:</span>
            <span className="font-medium capitalize">{agent.type}</span>
          </div>
          <div className="flex items-center justify-between text-gray-600">
            <span>Conversations:</span>
            <span className="font-medium">
              {agent.metrics.totalConversations}
            </span>
          </div>
          {agent.metrics.avgResponseTime > 0 && (
            <div className="flex items-center justify-between text-gray-600">
              <span>Avg Response:</span>
              <span className="font-medium">
                {Math.round(agent.metrics.avgResponseTime)}ms
              </span>
            </div>
          )}
          <div className="flex items-center justify-between text-gray-600">
            <span>Created:</span>
            <span className="font-medium">{formatDate(agent.createdAt)}</span>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
