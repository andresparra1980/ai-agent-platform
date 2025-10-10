/**
 * T087: Conversation Playback Component
 *
 * Displays a conversation with full message history in a chat-like interface.
 * Shows message metadata including timestamps, response times, and token usage.
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Zap, User, Bot } from "lucide-react";

export interface Message {
  messageId: string;
  sender: "user" | "agent";
  content: string;
  timestamp: number;
  agentMetadata?: {
    modelUsed: string;
    promptTokens: number;
    completionTokens: number;
    latency: number;
    langsmithTraceId?: string;
  };
  deliveryStatus?: "pending" | "sent" | "failed";
  deliveryError?: string;
}

export interface Conversation {
  conversationId: string;
  agentId: string;
  customerId: string;
  channelType: "telegram" | "whatsapp";
  status: "active" | "closed" | "archived";
  startedAt: number;
  lastMessageAt: number;
  messageCount: number;
  avgResponseTime: number;
  channelMetadata?: any;
}

interface ConversationPlaybackProps {
  conversation: Conversation;
  messages: Message[];
  agentName: string;
}

export function ConversationPlayback({
  conversation,
  messages,
  agentName,
}: ConversationPlaybackProps) {
  const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDuration = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  return (
    <div className="space-y-4">
      {/* Conversation Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Conversation Details</CardTitle>
            <Badge
              variant={
                conversation.status === "active"
                  ? "default"
                  : conversation.status === "closed"
                  ? "secondary"
                  : "outline"
              }
            >
              {conversation.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Agent:</span>
              <span className="ml-2 font-medium">{agentName}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Customer ID:</span>
              <span className="ml-2 font-mono text-xs">{conversation.customerId}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Channel:</span>
              <span className="ml-2 font-medium capitalize">{conversation.channelType}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Messages:</span>
              <span className="ml-2 font-medium">{conversation.messageCount}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Started:</span>
              <span className="ml-2">{formatTimestamp(conversation.startedAt)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Avg Response:</span>
              <span className="ml-2">{formatDuration(conversation.avgResponseTime)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Message Thread */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Message History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                No messages in this conversation
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.messageId}
                  className={`flex ${
                    message.sender === "user" ? "justify-start" : "justify-end"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-4 ${
                      message.sender === "user"
                        ? "bg-muted"
                        : "bg-primary text-primary-foreground"
                    }`}
                  >
                    {/* Message Header */}
                    <div className="flex items-center gap-2 mb-2">
                      {message.sender === "user" ? (
                        <User className="h-4 w-4" />
                      ) : (
                        <Bot className="h-4 w-4" />
                      )}
                      <span className="text-xs font-medium">
                        {message.sender === "user" ? "User" : "Agent"}
                      </span>
                      <span className="text-xs opacity-70">
                        {formatTimestamp(message.timestamp)}
                      </span>
                    </div>

                    {/* Message Content */}
                    <div className="whitespace-pre-wrap break-words">
                      {message.content}
                    </div>

                    {/* Agent Metadata */}
                    {message.sender === "agent" && message.agentMetadata && (
                      <div className="mt-3 pt-3 border-t border-primary-foreground/20">
                        <div className="flex flex-wrap gap-3 text-xs opacity-70">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDuration(message.agentMetadata.latency)}
                          </div>
                          <div className="flex items-center gap-1">
                            <Zap className="h-3 w-3" />
                            {message.agentMetadata.promptTokens + message.agentMetadata.completionTokens} tokens
                          </div>
                          <div className="font-mono">
                            {message.agentMetadata.modelUsed.split("/")[1] || message.agentMetadata.modelUsed}
                          </div>
                          {/* T088: LangSmith Trace Link */}
                          {message.agentMetadata.langsmithTraceId && (
                            <a
                              href={`https://smith.langchain.com/o/traces/${message.agentMetadata.langsmithTraceId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary-foreground underline hover:opacity-100"
                            >
                              View Trace
                            </a>
                          )}
                        </div>

                        {/* Delivery Status */}
                        {message.deliveryStatus && message.deliveryStatus !== "sent" && (
                          <div className="mt-2">
                            <Badge
                              variant={
                                message.deliveryStatus === "failed"
                                  ? "destructive"
                                  : "secondary"
                              }
                            >
                              {message.deliveryStatus}
                            </Badge>
                            {message.deliveryError && (
                              <p className="text-xs mt-1 text-destructive">
                                {message.deliveryError}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
