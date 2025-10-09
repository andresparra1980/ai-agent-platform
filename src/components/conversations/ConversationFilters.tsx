/**
 * Conversation Filters Component
 *
 * T064: Filter conversations by date range, customer, status, and agent
 * Phase 5: User Story 2 - Conversation UI
 */

"use client";

import { useState } from "react";

export interface ConversationFilters {
  agentId?: string;
  customerId?: string;
  status?: "active" | "closed" | "archived";
  dateFrom?: number;
  dateTo?: number;
}

interface ConversationFiltersProps {
  onFiltersChange: (filters: ConversationFilters) => void;
  agents?: Array<{ agentId: string; name: string }>;
}

export function ConversationFiltersComponent({
  onFiltersChange,
  agents = [],
}: ConversationFiltersProps) {
  const [agentId, setAgentId] = useState<string>("");
  const [customerId, setCustomerId] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");

  const handleApplyFilters = () => {
    const filters: ConversationFilters = {};

    if (agentId) filters.agentId = agentId;
    if (customerId) filters.customerId = customerId;
    if (status) filters.status = status as "active" | "closed" | "archived";
    if (dateFrom) filters.dateFrom = new Date(dateFrom).getTime();
    if (dateTo) filters.dateTo = new Date(dateTo).getTime();

    onFiltersChange(filters);
  };

  const handleClearFilters = () => {
    setAgentId("");
    setCustomerId("");
    setStatus("");
    setDateFrom("");
    setDateTo("");
    onFiltersChange({});
  };

  return (
    <div className="bg-white border rounded-lg p-4 space-y-4">
      <h3 className="font-medium text-gray-900">Filter Conversations</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Agent filter */}
        {agents.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Agent
            </label>
            <select
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All agents</option>
              {agents.map((agent) => (
                <option key={agent.agentId} value={agent.agentId}>
                  {agent.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Customer ID filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Customer ID
          </label>
          <input
            type="text"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            placeholder="Enter customer ID..."
            className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Status filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="closed">Closed</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {/* Date from filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            From Date
          </label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Date to filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            To Date
          </label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2">
        <button
          onClick={handleApplyFilters}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          Apply Filters
        </button>
        <button
          onClick={handleClearFilters}
          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
        >
          Clear Filters
        </button>
      </div>
    </div>
  );
}
