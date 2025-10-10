/**
 * T086: Metrics Summary Component
 *
 * Displays key performance indicators for an agent including:
 * - Conversation counts by status
 * - Message statistics
 * - Response time metrics
 * - Token usage
 * - Recent activity
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  MessageSquare,
  Clock,
  TrendingUp,
  Users,
  Activity,
  Zap
} from "lucide-react";

export interface AgentMetrics {
  agent: {
    id: string;
    name: string;
    status: string;
    currentConfigVersion: number;
  };
  conversations: {
    total: number;
    active: number;
    closed: number;
    archived: number;
  };
  messages: {
    total: number;
    userMessages: number;
    agentMessages: number;
    avgPerConversation: number;
  };
  performance: {
    avgResponseTime: number;
    totalPromptTokens: number;
    totalCompletionTokens: number;
    totalTokens: number;
  };
  recentActivity: {
    conversations: number;
    messages: number;
  };
}

interface MetricsSummaryProps {
  metrics: AgentMetrics;
}

export function MetricsSummary({ metrics }: MetricsSummaryProps) {
  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatDuration = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  return (
    <div className="space-y-6">
      {/* Agent Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Agent Status</CardTitle>
            <Badge
              variant={
                metrics.agent.status === "active"
                  ? "default"
                  : metrics.agent.status === "draft"
                  ? "secondary"
                  : "outline"
              }
            >
              {metrics.agent.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground">
            Config Version: {metrics.agent.currentConfigVersion}
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Total Conversations */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Conversations
            </CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(metrics.conversations.total)}
            </div>
            <div className="flex gap-2 mt-2 text-xs text-muted-foreground">
              <span className="text-green-600">
                {metrics.conversations.active} active
              </span>
              <span>•</span>
              <span>{metrics.conversations.closed} closed</span>
            </div>
          </CardContent>
        </Card>

        {/* Average Response Time */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Avg Response Time
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatDuration(metrics.performance.avgResponseTime)}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {metrics.messages.agentMessages} responses
            </p>
          </CardContent>
        </Card>

        {/* Total Messages */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Messages
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(metrics.messages.total)}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {metrics.messages.avgPerConversation.toFixed(1)} avg per conversation
            </p>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Last 7 Days
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(metrics.recentActivity.conversations)}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {formatNumber(metrics.recentActivity.messages)} messages
            </p>
          </CardContent>
        </Card>

        {/* Token Usage */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Token Usage
            </CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(metrics.performance.totalTokens)}
            </div>
            <div className="flex gap-2 mt-2 text-xs text-muted-foreground">
              <span>{formatNumber(metrics.performance.totalPromptTokens)} prompt</span>
              <span>•</span>
              <span>{formatNumber(metrics.performance.totalCompletionTokens)} completion</span>
            </div>
          </CardContent>
        </Card>

        {/* Message Breakdown */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Message Types
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(metrics.messages.userMessages)}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              user messages received
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
