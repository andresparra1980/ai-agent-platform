/**
 * Message Thread Component
 *
 * T063: Displays conversation messages with sender info and timestamps
 * Phase 5: User Story 2 - Conversation UI
 */

"use client";

import { Doc } from "../../../convex/_generated/dataModel";

interface MessageThreadProps {
  messages: Array<Doc<"messages">>;
  agentName?: string;
}

export function MessageThread({ messages, agentName }: MessageThreadProps) {
  if (messages.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        No messages yet. Start the conversation!
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      {messages.map((message) => {
        const isUser = message.sender === "user";

        return (
          <div
            key={message._id}
            className={`flex ${isUser ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[70%] rounded-lg p-4 ${
                isUser
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-900"
              }`}
            >
              {/* Sender label */}
              <div className={`text-xs font-medium mb-1 ${
                isUser ? "text-blue-100" : "text-gray-500"
              }`}>
                {isUser ? "Customer" : agentName || "Agent"}
              </div>

              {/* Message content */}
              <div className="whitespace-pre-wrap break-words">
                {message.content}
              </div>

              {/* Timestamp and metadata */}
              <div className={`mt-2 text-xs ${
                isUser ? "text-blue-100" : "text-gray-500"
              }`}>
                {new Date(message.timestamp).toLocaleString()}

                {/* AI metadata for agent messages */}
                {!isUser && message.agentMetadata && (
                  <div className="mt-1 space-x-2">
                    <span>Model: {message.agentMetadata.modelUsed}</span>
                    <span>•</span>
                    <span>
                      {(message.agentMetadata.latency / 1000).toFixed(1)}s
                    </span>
                    {message.agentMetadata.completionTokens > 0 && (
                      <>
                        <span>•</span>
                        <span>{message.agentMetadata.completionTokens} tokens</span>
                      </>
                    )}
                  </div>
                )}

                {/* Delivery status */}
                {message.deliveryStatus && message.deliveryStatus !== "sent" && (
                  <div className="mt-1">
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs ${
                        message.deliveryStatus === "failed"
                          ? "bg-red-100 text-red-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {message.deliveryStatus}
                    </span>
                    {message.deliveryError && (
                      <span className="ml-2 text-xs">
                        Error: {message.deliveryError}
                      </span>
                    )}
                  </div>
                )}

                {/* LangSmith trace link */}
                {!isUser &&
                  message.agentMetadata?.langsmithTraceId && (
                    <div className="mt-1">
                      <a
                        href={`https://smith.langchain.com/public/${message.agentMetadata.langsmithTraceId}/r`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        View trace →
                      </a>
                    </div>
                  )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
