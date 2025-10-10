/**
 * T090: Performance Charts Component
 *
 * Visualizes agent performance metrics over time using charts:
 * - Response time trends (line chart)
 * - Conversation volume (bar chart)
 * - Token usage trends (area chart)
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface TimeSeriesDataPoint {
  date: string;
  conversations: number;
  messages: number;
  avgResponseTime: number;
  totalTokens: number;
  responseCount: number;
}

interface PerformanceChartsProps {
  data: TimeSeriesDataPoint[];
  timeRange: {
    startDate?: string;
    endDate?: string;
    days: number;
  };
}

export function PerformanceCharts({ data, timeRange }: PerformanceChartsProps) {
  // Format date for display (MM/DD)
  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  };

  // Format duration for tooltip
  const formatDuration = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  // Format large numbers (K, M)
  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  // Prepare chart data with formatted dates
  const chartData = data.map((point) => ({
    ...point,
    displayDate: formatDate(point.date),
  }));

  return (
    <div className="space-y-6">
      {/* Response Time Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Response Time Trend</CardTitle>
          <p className="text-sm text-muted-foreground">
            Average response time over the last {timeRange.days} days
          </p>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="displayDate"
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={formatDuration}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--background))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                }}
                labelStyle={{ color: "hsl(var(--foreground))" }}
                formatter={(value: number) => [formatDuration(value), "Avg Response Time"]}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="avgResponseTime"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ fill: "hsl(var(--primary))", r: 4 }}
                activeDot={{ r: 6 }}
                name="Avg Response Time"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Conversation Volume Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Conversation Volume</CardTitle>
          <p className="text-sm text-muted-foreground">
            Daily conversation count over the last {timeRange.days} days
          </p>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="displayDate"
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--background))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                }}
                labelStyle={{ color: "hsl(var(--foreground))" }}
              />
              <Legend />
              <Bar
                dataKey="conversations"
                fill="hsl(var(--primary))"
                radius={[4, 4, 0, 0]}
                name="Conversations"
              />
              <Bar
                dataKey="messages"
                fill="hsl(var(--muted-foreground))"
                radius={[4, 4, 0, 0]}
                name="Messages"
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Token Usage Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Token Usage Trend</CardTitle>
          <p className="text-sm text-muted-foreground">
            Daily token consumption over the last {timeRange.days} days
          </p>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="displayDate"
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={formatNumber}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--background))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                }}
                labelStyle={{ color: "hsl(var(--foreground))" }}
                formatter={(value: number) => [formatNumber(value), "Tokens"]}
              />
              <Legend />
              <Area
                type="monotone"
                dataKey="totalTokens"
                stroke="hsl(var(--primary))"
                fill="hsl(var(--primary))"
                fillOpacity={0.3}
                name="Total Tokens"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
