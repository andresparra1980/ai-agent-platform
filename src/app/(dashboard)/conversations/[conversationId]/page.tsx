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
import Link from "next/link";
import { use } from "react";

interface ConversationDetailPageProps {
  params: Promise<{
    conversationId: string;
  }>;
}

export default function ConversationDetailPage({
  params,
}: ConversationDetailPageProps) {
  const { conversationId } = use(params);

  const conversationData = useQuery(api.conversations.get, {
    conversationId,
  });

  if (conversationData === undefined) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center">Loading conversation...</div>
      </div>
    );
  }

  if (!conversationData) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center text-gray-500">
          Conversation not found
        </div>
        <div className="mt-4 text-center">
          <Link
            href="/conversations"
            className="text-blue-600 hover:underline"
          >
            ← Back to conversations
          </Link>
        </div>
      </div>
    );
  }

  const { conversation, messages, agent } = conversationData;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/conversations"
          className="text-blue-600 hover:underline mb-2 inline-block"
        >
          ← Back to conversations
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Conversation Details</h1>
      </div>

      {/* Conversation Info Card */}
      <div className="bg-white border rounded-lg p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <div className="text-sm font-medium text-gray-500">Agent</div>
            <div className="mt-1 text-lg font-medium text-gray-900">
              {agent.name}
            </div>
          </div>

          <div>
            <div className="text-sm font-medium text-gray-500">Customer</div>
            <div className="mt-1 text-lg font-medium text-gray-900">
              {conversation.customerId}
            </div>
            {conversation.channelMetadata?.username && (
              <div className="text-sm text-gray-600">
                @{conversation.channelMetadata.username}
              </div>
            )}
          </div>

          <div>
            <div className="text-sm font-medium text-gray-500">Status</div>
            <div className="mt-1">
              <span
                className={`inline-block px-3 py-1 text-sm rounded-full ${
                  conversation.status === "active"
                    ? "bg-green-100 text-green-800"
                    : conversation.status === "closed"
                    ? "bg-gray-100 text-gray-800"
                    : "bg-yellow-100 text-yellow-800"
                }`}
              >
                {conversation.status}
              </span>
            </div>
          </div>

          <div>
            <div className="text-sm font-medium text-gray-500">Channel</div>
            <div className="mt-1 text-lg font-medium text-gray-900 capitalize">
              {conversation.channelType}
            </div>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <div className="text-sm font-medium text-gray-500">Started</div>
            <div className="mt-1 text-sm text-gray-900">
              {new Date(conversation.startedAt).toLocaleString()}
            </div>
          </div>

          <div>
            <div className="text-sm font-medium text-gray-500">
              Last Message
            </div>
            <div className="mt-1 text-sm text-gray-900">
              {new Date(conversation.lastMessageAt).toLocaleString()}
            </div>
          </div>

          {conversation.avgResponseTime > 0 && (
            <div>
              <div className="text-sm font-medium text-gray-500">
                Avg Response Time
              </div>
              <div className="mt-1 text-sm text-gray-900">
                {(conversation.avgResponseTime / 1000).toFixed(1)}s
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 pt-4 border-t">
          <div className="text-sm font-medium text-gray-500">Message Count</div>
          <div className="mt-1 text-2xl font-bold text-gray-900">
            {conversation.messageCount}
          </div>
        </div>
      </div>

      {/* Message Thread */}
      <div className="bg-white border rounded-lg">
        <div className="border-b p-4">
          <h2 className="text-xl font-semibold text-gray-900">
            Message History
          </h2>
        </div>
        <MessageThread messages={messages} agentName={agent.name} />
      </div>
    </div>
  );
}
