/**
 * HTTP Routes for Convex
 *
 * Clerk handles authentication, so no auth HTTP routes needed here.
 * Telegram webhook routes are in telegram.ts as a separate router.
 */

import { httpRouter } from "convex/server";

const http = httpRouter();

// Clerk handles authentication via middleware
// No HTTP routes needed for auth

// Note: Telegram routes are in telegram.ts as a separate router

export default http;
