/**
 * LangSmith Tracer Helper
 *
 * This file uses Node.js APIs and must run in Node.js runtime.
 * It's separated to avoid bundling issues with V8 isolate runtime.
 */

"use node";

import { getLangchainCallbacks } from "langsmith/langchain";
import { RunCollectorCallbackHandler } from "@langchain/core/tracers/run_collector";

/**
 * Build LangSmith callbacks for tracing including run collector
 * This function can only be called from Node.js runtime (actions)
 *
 * @returns Array of callbacks including LangSmith tracer and run collector
 */
export async function buildLangSmithCallbacks() {
  try {
    const langsmithCallbacks = await getLangchainCallbacks();
    const runCollector = new RunCollectorCallbackHandler();
    return [...langsmithCallbacks, runCollector];
  } catch (error) {
    console.error("Failed to build LangSmith callbacks:", error);
    return undefined;
  }
}
