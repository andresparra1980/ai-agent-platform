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
import { MessageSquare } from "lucide-react";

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
    <div>
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <MessageSquare className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">Conversations</h1>
        </div>
        <p className="mt-2 text-muted-foreground">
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
