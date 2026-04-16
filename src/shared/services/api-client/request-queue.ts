/**
 * Request queue manager for handling requests during token refresh
 */

import { QueuedRequest } from "./types";

class RequestQueue {
  private queue: QueuedRequest[] = [];
  private isProcessing = false;

  /**
   * Add request to queue
   */
  enqueue(request: QueuedRequest): void {
    this.queue.push(request);
  }

  /**
   * Get all queued requests and clear queue
   */
  dequeueAll(): QueuedRequest[] {
    const requests = [...this.queue];
    this.queue = [];
    return requests;
  }

  /**
   * Clear queue and reject all requests
   */
  clear(error: Error): void {
    const requests = this.dequeueAll();
    requests.forEach((request) => request.reject(error));
  }

  /**
   * Check if queue is processing
   */
  getProcessing(): boolean {
    return this.isProcessing;
  }

  /**
   * Set processing state
   */
  setProcessing(value: boolean): void {
    this.isProcessing = value;
  }

  /**
   * Get queue length
   */
  getLength(): number {
    return this.queue.length;
  }
}

export const requestQueue = new RequestQueue();

