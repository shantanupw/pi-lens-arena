/**
 * Terms Service
 * Handles terms and conditions operations
 */

import {
  API_URLS,
  AUTH_CONFIG,
} from "@/shared/constants/api.constants";
import { TermsAndConditionsResponse } from "@/shared/types/auth.types";
import { getOrCreateRandomId } from "@/shared/utils/storage.utils";
import { apiClient } from "../api-client";

/**
 * Fetch terms and conditions from API
 * @returns Terms and conditions with title and HTML content
 */
export const getTermsAndConditions = async (): Promise<
  TermsAndConditionsResponse | null
> => {
  try {
    const randomId = await getOrCreateRandomId();
    const url = API_URLS.termsAndConditions(AUTH_CONFIG.organizationId);

    const response = await apiClient.get<{
      data: Array<{ title: string; description: string }>;
    }>(url, {
      isPublic: true,
      customHeaders: {
        accept: "*/*",
        "accept-language": "en-GB,en-US;q=0.9,en;q=0.8",
        "cache-control": "no-cache",
        "client-id": AUTH_CONFIG.organizationId,
        "client-type": "PI_LENS_WEB",
        pragma: "no-cache",
        randomid: randomId,
      },
    });

    // API returns array of terms, get the first one
    const termsData = response.data?.[0];
    if (termsData) {
      return {
        title: termsData.title,
        description: termsData.description,
      };
    }
    return null;
  } catch (error: any) {
    console.error("getTermsAndConditions error:", error);
    return null;
  }
};

