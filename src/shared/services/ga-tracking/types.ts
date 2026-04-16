// GA Tracking Types

import { GAEventName } from "./constants";

export interface GAEventParams {
  cid?: string;
  dl?: string;
  dt?: string;
  video_id?: string;
  source?: string;
  option_id?: string;
  [key: string]: string | undefined;
}

export interface GATrackEventPayload {
  eventName: GAEventName | string;
  params: GAEventParams;
}

export interface GATrackEventResponse {
  success: boolean;
  status?: number;
  error?: string;
}

export interface PiLensSocketEventParams {
  event: string;
  url: string;
  userid: string;
  failureReason?: string;
}
