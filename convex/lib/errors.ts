/**
 * Error Handling Utilities for Convex Functions
 *
 * Provides standard error response format and error codes for consistent
 * error handling across all Convex queries, mutations, and HTTP actions.
 */

/**
 * Standard error codes
 */
export enum ErrorCode {
  // Authentication errors
  UNAUTHENTICATED = "UNAUTHENTICATED",
  UNAUTHORIZED = "UNAUTHORIZED",
  INVALID_TOKEN = "INVALID_TOKEN",

  // Resource errors
  NOT_FOUND = "NOT_FOUND",
  ALREADY_EXISTS = "ALREADY_EXISTS",
  CONFLICT = "CONFLICT",

  // Validation errors
  VALIDATION_ERROR = "VALIDATION_ERROR",
  INVALID_INPUT = "INVALID_INPUT",
  MISSING_FIELD = "MISSING_FIELD",

  // Rate limiting
  RATE_LIMIT_EXCEEDED = "RATE_LIMIT_EXCEEDED",
  QUOTA_EXCEEDED = "QUOTA_EXCEEDED",

  // External service errors
  AI_MODEL_ERROR = "AI_MODEL_ERROR",
  CHANNEL_ERROR = "CHANNEL_ERROR",
  EXTERNAL_SERVICE_ERROR = "EXTERNAL_SERVICE_ERROR",

  // Internal errors
  INTERNAL_ERROR = "INTERNAL_ERROR",
  DATABASE_ERROR = "DATABASE_ERROR",
  CONFIGURATION_ERROR = "CONFIGURATION_ERROR",
}

/**
 * Standard error response format
 */
export interface ErrorResponse {
  code: ErrorCode;
  message: string;
  details?: Record<string, any>;
  timestamp: number;
}

/**
 * Custom error class for application errors
 */
export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = "AppError";
  }

  /**
   * Convert to standard error response format
   */
  toResponse(): ErrorResponse {
    return {
      code: this.code,
      message: this.message,
      details: this.details,
      timestamp: Date.now(),
    };
  }
}

/**
 * Create authentication error
 */
export function unauthenticatedError(message?: string): AppError {
  return new AppError(
    ErrorCode.UNAUTHENTICATED,
    message || "Authentication required. Please log in."
  );
}

/**
 * Create authorization error
 */
export function unauthorizedError(message?: string): AppError {
  return new AppError(
    ErrorCode.UNAUTHORIZED,
    message || "You don't have permission to access this resource."
  );
}

/**
 * Create not found error
 */
export function notFoundError(resource: string, id?: string): AppError {
  const message = id
    ? `${resource} with ID '${id}' not found.`
    : `${resource} not found.`;

  return new AppError(ErrorCode.NOT_FOUND, message);
}

/**
 * Create validation error
 */
export function validationError(
  message: string,
  details?: Record<string, any>
): AppError {
  return new AppError(ErrorCode.VALIDATION_ERROR, message, details);
}

/**
 * Create already exists error
 */
export function alreadyExistsError(resource: string, field: string): AppError {
  return new AppError(
    ErrorCode.ALREADY_EXISTS,
    `${resource} with this ${field} already exists.`
  );
}

/**
 * Create rate limit error
 */
export function rateLimitError(retryAfter?: number): AppError {
  const message = retryAfter
    ? `Rate limit exceeded. Please try again in ${retryAfter} seconds.`
    : "Rate limit exceeded. Please try again later.";

  return new AppError(ErrorCode.RATE_LIMIT_EXCEEDED, message, {
    retryAfter,
  });
}

/**
 * Create AI model error
 */
export function aiModelError(
  message: string,
  details?: Record<string, any>
): AppError {
  return new AppError(
    ErrorCode.AI_MODEL_ERROR,
    `AI model error: ${message}`,
    details
  );
}

/**
 * Create channel/messaging error
 */
export function channelError(
  channel: string,
  message: string,
  details?: Record<string, any>
): AppError {
  return new AppError(
    ErrorCode.CHANNEL_ERROR,
    `${channel} error: ${message}`,
    details
  );
}

/**
 * Create internal error
 */
export function internalError(
  message?: string,
  details?: Record<string, any>
): AppError {
  return new AppError(
    ErrorCode.INTERNAL_ERROR,
    message || "An internal error occurred. Please try again later.",
    details
  );
}

/**
 * Handle and format errors consistently
 * Use this in catch blocks to convert any error to AppError
 */
export function handleError(error: unknown): AppError {
  // Already an AppError
  if (error instanceof AppError) {
    return error;
  }

  // Standard Error
  if (error instanceof Error) {
    // Check for common error patterns
    if (error.message.includes("Unauthenticated")) {
      return unauthenticatedError(error.message);
    }
    if (error.message.includes("Unauthorized")) {
      return unauthorizedError(error.message);
    }
    if (error.message.includes("not found")) {
      return notFoundError("Resource");
    }

    // Default to internal error
    return internalError(error.message, {
      originalError: error.name,
      stack: error.stack,
    });
  }

  // Unknown error type
  return internalError("An unexpected error occurred", {
    error: String(error),
  });
}

/**
 * Log error with context
 * Use this to log errors before throwing or returning them
 */
export function logError(
  error: AppError,
  context?: Record<string, any>
): void {
  console.error("[ERROR]", {
    code: error.code,
    message: error.message,
    details: error.details,
    context,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Validate required fields in input
 */
export function validateRequired<T extends Record<string, any>>(
  input: T,
  requiredFields: (keyof T)[]
): void {
  const missingFields = requiredFields.filter(
    (field) => input[field] === undefined || input[field] === null
  );

  if (missingFields.length > 0) {
    throw validationError(`Missing required fields: ${missingFields.join(", ")}`, {
      missingFields,
    });
  }
}

/**
 * Validate string length
 */
export function validateStringLength(
  value: string,
  field: string,
  min?: number,
  max?: number
): void {
  if (min !== undefined && value.length < min) {
    throw validationError(
      `${field} must be at least ${min} characters long`,
      { field, actual: value.length, min }
    );
  }

  if (max !== undefined && value.length > max) {
    throw validationError(
      `${field} must be at most ${max} characters long`,
      { field, actual: value.length, max }
    );
  }
}

/**
 * Validate number range
 */
export function validateNumberRange(
  value: number,
  field: string,
  min?: number,
  max?: number
): void {
  if (min !== undefined && value < min) {
    throw validationError(`${field} must be at least ${min}`, {
      field,
      actual: value,
      min,
    });
  }

  if (max !== undefined && value > max) {
    throw validationError(`${field} must be at most ${max}`, {
      field,
      actual: value,
      max,
    });
  }
}

/**
 * Validate email format
 */
export function validateEmail(email: string): void {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw validationError("Invalid email format", { email });
  }
}
