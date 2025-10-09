/**
 * Conversation Detail Page
 *
 * T066: Detailed view of a single conversation with full message history
 * Phase 5: User Story 2 - Conversation UI
 */

"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { MessageThread } from "@/components/conversations/MessageThread";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Bot, User, Clock, MessageSquare, Zap } from "lucide-react";
import { use } from "react";
import { useRouter } from "next/navigation";

interface ConversationDetailPageProps {
  params: Promise<{
    conversationId: string;
  }>;
}

export default function ConversationDetailPage({
  params,
}: ConversationDetailPageProps) {
  const { conversationId } = use(params);
  const router = useRouter();

  const conversationData = useQuery(api.conversations.get, {
    conversationId,
  });

  if (conversationData === undefined) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading conversation...</p>
        </div>
      </div>
    );
  }

  if (!conversationData) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <MessageSquare className="h-16 w-16 text-muted-foreground mb-4" />
        <p className="text-muted-foreground mb-4">Conversation not found</p>
        <Button variant="outline" onClick={() => router.push("/conversations")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to conversations
        </Button>
      </div>
    );
  }

  const { conversation, messages, agent } = conversationData;

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/conversations")}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Conversations
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">Conversation Details</h1>
      </div>

      {/* Conversation Info Card */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Conversation Information</CardTitle>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-start gap-3">
              <Bot className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <div className="text-sm font-medium text-muted-foreground">Agent</div>
                <div className="mt-1 font-medium">
                  {agent.name}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <User className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <div className="text-sm font-medium text-muted-foreground">Customer</div>
                <div className="mt-1 font-medium">
                  {conversation.customerId}
                </div>
                {conversation.channelMetadata?.username && (
                  <div className="text-sm text-muted-foreground">
                    @{conversation.channelMetadata.username}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MessageSquare className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <div className="text-sm font-medium text-muted-foreground">Channel</div>
                <div className="mt-1 font-medium capitalize">
                  {conversation.channelType}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MessageSquare className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <div className="text-sm font-medium text-muted-foreground">Messages</div>
                <div className="mt-1 text-2xl font-bold">
                  {conversation.messageCount}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <div className="text-sm font-medium text-muted-foreground">Started</div>
                <div className="mt-1 text-sm">
                  {new Date(conversation.startedAt).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <div className="text-sm font-medium text-muted-foreground">
                  Last Message
                </div>
                <div className="mt-1 text-sm">
                  {new Date(conversation.lastMessageAt).toLocaleString()}
                </div>
              </div>
            </div>

            {conversation.avgResponseTime > 0 && (
              <div className="flex items-start gap-3">
                <Zap className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <div className="text-sm font-medium text-muted-foreground">
                    Avg Response Time
                  </div>
                  <div className="mt-1 text-sm">
                    {(conversation.avgResponseTime / 1000).toFixed(1)}s
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Message Thread */}
      <Card>
        <CardHeader>
          <CardTitle>Message History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <MessageThread messages={messages} agentName={agent.name} />
        </CardContent>
      </Card>
    </div>
  );
}
