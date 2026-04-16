import { API_BASE_URL } from "@/shared/constants/api.constants";
import { buildHeaders } from "@/shared/services/api-client/header-builder";
import { getUser } from "@/shared/utils/storage/userStorage";
import { getOnboardingStatus } from "@/shared/utils/storage/userStorage";

export interface StudentMetadata {
  classes: string;
  exam: string;
  first_name: string;
  last_name: string;
}

export interface VideoCoPilotAdditionalFields {
  video_id: string;
  video_type_id: string;
  subject: string[];
  chapter: string[];
  topic: string[];
  exam: string;
  screenshot_time: string;
  is_annotated: boolean;
  user_id: string;
  doubt_source: string;
  image_key: string;
  annotated_image: {
    startX: number;
    startY: number;
    endX: number;
    endY: number;
  };
  isAudioEnabled: boolean;
  isOnBoarding: boolean;
  isSMEDoubtAllocationEnabled: boolean;
  is_live: boolean;
  isCopilotLatexEnabled: boolean;
}

export interface VideoCoPilotRequest {
  conversation_id: string;
  intent_type: string;
  text: string;
  additional_fields: VideoCoPilotAdditionalFields;
  isSourceVIDEOCOPILOT: boolean;
  student_metadata: StudentMetadata;
  image: string;
}

export interface SSEChunk {
  status: "inprogress" | "done" | "failed";
  success: string;
  message_id: string;
  chunk_id: number | string;
  type?: "text" | "audio";
  field?: string;
  text: string | null;
  audio_chunk?: string;
  uploaded_url?: string;
  response_id?: string;
  sub_category_name?: string;
}

interface SendCoPilotMessageCallbacks {
  onChunk: (chunk: SSEChunk) => void;
  onError: (error: Error) => void;
  onDone: () => void;
}


const CO_PILOT_ENDPOINT = "/v1/nebula/video-co-pilot";

export const buildStudentMetadata = async (): Promise<StudentMetadata> => {
  const user = await getUser();
  const onboardingStatus = await getOnboardingStatus();

  const classes =
    onboardingStatus?.onboardingData?.classes?.[0] ??
    user?.profileId?.class ??
    "";
  const exam =
    onboardingStatus?.onboardingData?.exams?.[0] ??
    user?.profileId?.exams?.[0] ??
    "";

  return {
    classes,
    exam,
    first_name: user?.firstName ?? "",
    last_name: user?.lastName ?? "",
  };
};

export const formatSecondsToTimestamp = (totalSeconds: number): string => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
};

export const buildCoPilotRequest = (params: {
  conversationId: string;
  text: string;
  videoId: string;
  videoTypeId: string;
  screenshotTime: number | null;
  studentMetadata: StudentMetadata;
  imageUrl?: string | null;
  imageKey?: string | null;
  isAudioEnabled?: boolean;
}): VideoCoPilotRequest => {
  const {
    conversationId,
    text,
    videoId,
    videoTypeId,
    screenshotTime,
    studentMetadata,
    imageUrl,
    imageKey,
    isAudioEnabled = false,
  } = params;

  return {
    conversation_id: conversationId,
    intent_type: "VIDEO_CO_PILOT",
    text,
    additional_fields: {
      video_id: videoId,
      video_type_id: videoTypeId,
      subject: [],
      chapter: [],
      topic: [],
      exam: "",
      screenshot_time: formatSecondsToTimestamp(screenshotTime ?? 0),
      is_annotated: false,
      user_id: "",
      doubt_source: "PI_LENS",
      image_key: imageKey ?? "",
      annotated_image: { startX: 0, startY: 0, endX: 0, endY: 0 },
      isAudioEnabled,
      isOnBoarding: false,
      isSMEDoubtAllocationEnabled: false,
      is_live: false,
      isCopilotLatexEnabled: true,
    },
    isSourceVIDEOCOPILOT: true,
    student_metadata: studentMetadata,
    image: imageUrl ?? "",
  };
};

export const sendCoPilotMessage = async (
  request: VideoCoPilotRequest,
  callbacks: SendCoPilotMessageCallbacks,
  signal?: AbortSignal,
): Promise<void> => {
  const { onChunk, onError, onDone } = callbacks;

  try {
    const headers = await buildHeaders({
      customHeaders: { Accept: "text/event-stream" },
    });

    const base = API_BASE_URL?.endsWith("/")
      ? API_BASE_URL.slice(0, -1)
      : API_BASE_URL;
    const url = `${base}${CO_PILOT_ENDPOINT}`;

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(request),
      signal,
    });

    if (!response.ok) {
      const errorText = await response.text();
      onError(
        new Error(
          `API Error: ${response.status} ${response.statusText} - ${errorText}`,
        ),
      );
      return;
    }

    const reader = response.body?.getReader();

    if (!reader) {
      onError(new Error("Response body is not readable"));
      return;
    }

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();

        if (!trimmed || !trimmed.startsWith("data:")) {
          continue;
        }

        const jsonStr = trimmed.slice(5).trim();

        if (!jsonStr || jsonStr === "[DONE]") {
          continue;
        }

        try {
          const chunk = JSON.parse(jsonStr) as SSEChunk;
          onChunk(chunk);
        } catch {
          console.error("[VideoCoPilot] Failed to parse SSE chunk", {
            raw: jsonStr,
          });
        }
      }
    }

    if (buffer.trim()) {
      const trimmed = buffer.trim();
      if (trimmed.startsWith("data:")) {
        const jsonStr = trimmed.slice(5).trim();
        if (jsonStr && jsonStr !== "[DONE]") {
          try {
            const chunk = JSON.parse(jsonStr) as SSEChunk;
            onChunk(chunk);
          } catch {
            console.error("[VideoCoPilot] Failed to parse final SSE chunk", {
              raw: jsonStr,
            });
          }
        }
      }
    }

    onDone();
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === "AbortError") {
      onDone();
      return;
    }
    onError(error instanceof Error ? error : new Error(String(error)));
  }
};
