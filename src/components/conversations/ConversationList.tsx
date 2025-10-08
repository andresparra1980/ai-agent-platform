/**
 * Conversation List Component
 *
 * T062: Displays list of conversations with filters and pagination
 * Phase 5: User Story 2 - Conversation UI
 */

"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import Link from "next/link";
import { useState } from "react";

interface ConversationListProps {
  agentId?: string;
  customerId?: string;
}

export function ConversationList({ agentId, customerId }: ConversationListProps) {
  const [statusFilter, setStatusFilter] = useState<"active" | "closed" | "archived" | undefined>();
  const [dateFrom, setDateFrom] = useState<number | undefined>();
  const [dateTo, setDateTo] = useState<number | undefined>();

  const conversations = useQuery(api.conversations.list, {
    agentId,
    customerId,
    status: statusFilter,
    dateFrom,
    dateTo,
    limit: 50,
  });

  if (conversations === undefined) {
    return <div className="p-4">Loading conversations...</div>;
  }

  if (conversations.conversations.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">
        No conversations found. Start chatting with an agent to see conversations here.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-4 p-4 bg-gray-50 rounded-lg">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Status
          </label>
          <select
            value={statusFilter || "all"}
            onChange={(e) =>
              setStatusFilter(
                e.target.value === "all" ? undefined : (e.target.value as any)
              )
            }
            className="px-3 py-2 border rounded-md"
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="closed">Closed</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Conversation List */}
      <div className="space-y-2">
        {conversations.conversations.map((conversation) => (
          <Link
            key={conversation._id}
            href={`/conversations/${conversation.conversationId}`}
            className="block p-4 bg-white border rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="flex justify-between items-start mb-2">
              <div className="flex-1">
                <h3 className="font-medium text-gray-900">
                  {conversation.agentName}
                </h3>
                <p className="text-sm text-gray-500">
                  Customer: {conversation.customerId}
                  {conversation.channelMetadata?.username && (
                    <span className="ml-2">
                      (@{conversation.channelMetadata.username})
                    </span>
                  )}
                </p>
              </div>
              <div className="text-right">
                <span
                  className={`inline-block px-2 py-1 text-xs rounded ${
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

            <div className="flex justify-between items-center text-sm text-gray-600">
              <span>{conversation.messageCount} messages</span>
              <span>
                {new Date(conversation.lastMessageAt).toLocaleString()}
              </span>
            </div>

            {conversation.avgResponseTime > 0 && (
              <div className="mt-2 text-xs text-gray-500">
                Avg response time: {(conversation.avgResponseTime / 1000).toFixed(1)}s
              </div>
            )}
          </Link>
        ))}
      </div>

      {conversations.hasMore && (
        <div className="p-4 text-center">
          <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            Load More
          </button>
        </div>
      )}
    </div>
  );
}
