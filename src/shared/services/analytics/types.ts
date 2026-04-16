// Google Analytics Core Types
// Base interfaces used by analytics service and Pi Lens events

/**
 * Base event parameters interface
 * All event parameter interfaces should extend this
 */
export interface GAEventParams {
  [key: string]: string | number | boolean | undefined;
}

/**
 * Page view parameters
 */
export interface GAPageViewParams {
  page_title?: string;
  page_location?: string;
  page_path?: string;
}

/**
 * User properties for GA
 */
export interface GAUserProperties {
  user_id?: string;
  user_type?: string;
  [key: string]: string | number | undefined;
}

/**
 * Context for tracking - where the analytics is being called from
 */
export enum GAContext {
  WEB = "web",
  EXTENSION = "extension",
  SIDEPANEL = "sidepanel",
  POPUP = "popup",
  CONTENT_SCRIPT = "content_script",
  BACKGROUND = "background",
}
