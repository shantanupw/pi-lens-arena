/**
 * Retry utility with exponential backoff
 * Provides retry logic for API calls with configurable options
 */

export interface RetryOptions {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  shouldRetry?: (error: any) => boolean;
  onRetry?: (attempt: number, error: any) => void;
}

/**
 * Default retry options
 */
const DEFAULT_RETRY_OPTIONS: Required<
  Omit<RetryOptions, "shouldRetry" | "onRetry">
> = {
  maxRetries: 3,
  initialDelay: 1000, // 1 second
  maxDelay: 5000, // 5 seconds
};

/**
 * Calculate delay with exponential backoff and jitter
 * @param attempt - Current retry attempt (0-indexed)
 * @param initialDelay - Initial delay in milliseconds
 * @param maxDelay - Maximum delay in milliseconds
 * @returns Delay in milliseconds
 */
const calculateDelay = (
  attempt: number,
  initialDelay: number,
  maxDelay: number
): number => {
  // Exponential backoff: initialDelay * 2^attempt
  const exponentialDelay = initialDelay * Math.pow(2, attempt);

  // Add jitter (random value between 0 and 0.3 of the delay)
  const jitter = Math.random() * 0.3 * exponentialDelay;

  // Cap at maxDelay
  return Math.min(exponentialDelay + jitter, maxDelay);
};

/**
 * Sleep for specified milliseconds
 */
const sleep = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

/**
 * Retry a function with exponential backoff
 * @param fn - Function to retry (should return a Promise)
 * @param options - Retry configuration options
 * @returns Promise that resolves with the function result or rejects after max retries
 */
export const retryWithBackoff = async <T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> => {
  const {
    maxRetries = DEFAULT_RETRY_OPTIONS.maxRetries,
    initialDelay = DEFAULT_RETRY_OPTIONS.initialDelay,
    maxDelay = DEFAULT_RETRY_OPTIONS.maxDelay,
    shouldRetry,
    onRetry,
  } = options;

  let lastError: any;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      // Check if we should retry this error
      if (shouldRetry && !shouldRetry(error)) {
        throw error;
      }

      // Don't retry on the last attempt
      if (attempt >= maxRetries) {
        break;
      }

      // Calculate delay for this attempt
      const delay = calculateDelay(attempt, initialDelay, maxDelay);

      // Call onRetry callback if provided
      if (onRetry) {
        onRetry(attempt + 1, error);
      }

      // Wait before retrying
      await sleep(delay);
    }
  }

  // All retries exhausted, throw the last error
  throw lastError;
};

/**
 * Check if error is a 409 status code error
 * @param error - Error object to check
 * @returns true if error is 409, false otherwise
 */
export const is409Error = (error: any): boolean => {
  // Check for ApiError with status 409
  if (error?.status === 409) {
    return true;
  }

  // Check for Error message containing 409
  if (error?.message && typeof error.message === "string") {
    return error.message.includes("409") || error.message.includes("Conflict");
  }

  // Check for response status
  if (error?.response?.status === 409) {
    return true;
  }

  return false;
};
