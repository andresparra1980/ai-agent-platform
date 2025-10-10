/**
 * T085: Agent Dashboard Page
 *
 * Main dashboard for viewing agent performance metrics, conversation history,
 * and analytics. Displays MetricsSummary and recent conversations.
 */

"use client";

import { use } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loading } from "@/components/ui/loading";
import { MetricsSummary } from "@/components/agents/MetricsSummary";
import { PerformanceCharts } from "@/components/agents/PerformanceCharts";
import { ArrowLeft, RefreshCw, Download } from "lucide-react";

export default function AgentDashboardPage({
  params,
}: {
  params: Promise<{ agentId: string }>;
}) {
  const { agentId } = use(params);
  const router = useRouter();

  // Query agent metrics
  const metrics = useQuery(api.agents.getAgentMetrics, { agentId });

  // Query recent conversations for this agent
  const conversationsResult = useQuery(api.conversations.list, {
    agentId,
    limit: 10,
  });

  // T090: Query time-series data for charts
  const timeSeriesData = useQuery(api.agents.getAgentTimeSeries, {
    agentId,
    days: 30,
  });

  if (metrics === undefined || conversationsResult === undefined || timeSeriesData === undefined) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loading size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  const conversations = conversationsResult.conversations || [];

  const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString();
  };

  // T089: Export conversations to CSV
  const exportToCSV = () => {
    const csvHeaders = ["Conversation ID", "Customer ID", "Channel", "Status", "Messages", "Started", "Last Message"];
    const csvRows = conversations.map((conv) => [
      conv.conversationId,
      conv.customerId,
      conv.channelType,
      conv.status,
      conv.messageCount.toString(),
      new Date(conv.startedAt).toISOString(),
      new Date(conv.lastMessageAt).toISOString(),
    ]);

    const csvContent = [
      csvHeaders.join(","),
      ...csvRows.map((row) => row.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${metrics.agent.name}-conversations-${new Date().toISOString()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // T089: Export metrics to JSON
  const exportToJSON = () => {
    const exportData = {
      agent: metrics.agent,
      metrics: {
        conversations: metrics.conversations,
        messages: metrics.messages,
        performance: metrics.performance,
        recentActivity: metrics.recentActivity,
      },
      conversations: conversations.map((conv) => ({
        conversationId: conv.conversationId,
        customerId: conv.customerId,
        channelType: conv.channelType,
        status: conv.status,
        messageCount: conv.messageCount,
        startedAt: new Date(conv.startedAt).toISOString(),
        lastMessageAt: new Date(conv.lastMessageAt).toISOString(),
      })),
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${metrics.agent.name}-export-${new Date().toISOString()}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`/agents/${agentId}`)}
            className="mb-2"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Agent
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">
            {metrics.agent.name} - Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Performance metrics and conversation insights
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={exportToCSV}
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={exportToJSON}
          >
            <Download className="mr-2 h-4 w-4" />
            Export JSON
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Metrics Summary */}
      <MetricsSummary metrics={metrics} />

      {/* T090: Performance Charts */}
      <PerformanceCharts
        data={timeSeriesData.data}
        timeRange={timeSeriesData.timeRange}
      />

      {/* Recent Conversations */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Conversations</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/conversations?agentId=${agentId}`)}
            >
              View All
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {conversations.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              No conversations yet
            </div>
          ) : (
            <div className="space-y-3">
              {conversations.map((conversation) => (
                <div
                  key={conversation.conversationId}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() =>
                    router.push(`/conversations/${conversation.conversationId}`)
                  }
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">
                        {conversation.customerId}
                      </span>
                      <span
                        className={`inline-block w-2 h-2 rounded-full ${
                          conversation.status === "active"
                            ? "bg-green-500"
                            : conversation.status === "closed"
                            ? "bg-gray-500"
                            : "bg-yellow-500"
                        }`}
                      />
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="capitalize">{conversation.channelType}</span>
                      <span>•</span>
                      <span>{conversation.messageCount} messages</span>
                      <span>•</span>
                      <span>{formatTimestamp(conversation.lastMessageAt)}</span>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {conversation.status}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => router.push(`/agents/${agentId}`)}
          >
            Edit Configuration
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push(`/conversations?agentId=${agentId}`)}
          >
            View All Conversations
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push(`/agents/${agentId}`)}
          >
            Manage Channels
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
