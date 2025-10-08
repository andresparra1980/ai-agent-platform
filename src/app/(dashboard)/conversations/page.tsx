/**
 * Conversations Page
 *
 * T065: Main page for viewing all conversations
 * Phase 5: User Story 2 - Conversation UI
 */

"use client";

import { ConversationList } from "@/components/conversations/ConversationList";
import {
  ConversationFiltersComponent,
  ConversationFilters,
} from "@/components/conversations/ConversationFilters";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useState } from "react";

export default function ConversationsPage() {
  const [filters, setFilters] = useState<ConversationFilters>({});

  // Load agents for filter dropdown
  const agentsResult = useQuery(api.agents.list, {});
  const agents = agentsResult?.agents || [];

  const agentOptions = agents.map((agent) => ({
    agentId: agent.agentId,
    name: agent.name,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Conversations</h1>
        <p className="mt-2 text-gray-600">
          View and manage all customer conversations across your agents
        </p>
      </div>

      {/* Filters */}
      <div className="mb-6">
        <ConversationFiltersComponent
          onFiltersChange={setFilters}
          agents={agentOptions}
        />
      </div>

      {/* Conversation List */}
      <ConversationList
        agentId={filters.agentId}
        customerId={filters.customerId}
      />
    </div>
  );
}
