// GA Tracking Service - Main Export

export {
  GA_MEASUREMENT_ID,
  GA_API_KEY,
  GA_COLLECT_ENDPOINT,
  GA_CID_STORAGE_KEY,
  GAEventName,
} from "./constants";

export type {
  GAEventParams,
  GATrackEventPayload,
  GATrackEventResponse,
} from "./types";

export {
  getOrCreateClientId,
  buildGa4CollectUrl,
  sendGa4Event,
} from "./ga-tracking.service";
