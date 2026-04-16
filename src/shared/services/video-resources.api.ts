import type { VideoResourceResponse } from "@/shared/types/video-resources.types";
import { apiClient } from "@/shared/services/api-client";

/**
 * Video resources by resource entity ID (sidepanel / pi-lens-service).
 */
export async function fetchVideoResourcesByEntityId(
  entityId: string,
): Promise<VideoResourceResponse> {
  if (!entityId) {
    throw new Error("Entity ID is required to fetch video resources");
  }

  const response = await apiClient.get<VideoResourceResponse>(
    `/pi-lens-service/v1/resources/${entityId}`,
  );
  return response;
}
