import { apiClient } from "@/shared/services/api-client";

interface SignedUrlResponseData {
  uploadUrl: string;
  _id: string;
  name: string;
  key: string;
  baseUrl: string;
}

interface SignedUrlResponse {
  statusCode: number;
  data: SignedUrlResponseData;
  success: boolean;
  dataFrom: string;
}

const SIGNED_URL_ENDPOINT = "/v1/files/signed-url";
const ASK_DOUBT_TYPE = "ASK_DOUBT";
const PNG_EXTENSION = "png";

const createUuid = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const parseSignedUrlData = (
  response: SignedUrlResponse,
): SignedUrlResponseData => {
  if (!response?.success || !response?.data?.uploadUrl) {
    throw new Error("Invalid signed URL response");
  }

  return response.data;
};

const loadImageFromDataUrl = async (dataUrl: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve(image);
    };
    image.onerror = () => {
      reject(new Error("Unable to load screenshot image"));
    };
    image.src = dataUrl;
  });

const convertDataUrlToPngBlob = async (dataUrl: string): Promise<Blob> => {
  const image = await loadImageFromDataUrl(dataUrl);

  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;

  if (!width || !height) {
    throw new Error("Screenshot dimensions are invalid");
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Unable to initialize screenshot canvas");
  }

  context.drawImage(image, 0, 0, width, height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Unable to generate PNG screenshot blob"));
          return;
        }
        resolve(blob);
      },
      "image/png",
      1,
    );
  });
};

export interface AskDoubtSignedUrlResponse {
  uploadUrl: string;
  imageUrl: string;
  key: string;
}

export const getSignedUrlForAskDoubt =
  async (): Promise<AskDoubtSignedUrlResponse> => {
  const params = new URLSearchParams({
    name: createUuid(),
    extension: PNG_EXTENSION,
    type: ASK_DOUBT_TYPE,
  });

  const response = await apiClient.get<SignedUrlResponse>(
    `${SIGNED_URL_ENDPOINT}?${params.toString()}`,
  );
  const signedUrlData = parseSignedUrlData(response);
  return {
    uploadUrl: signedUrlData.uploadUrl,
    imageUrl: `${signedUrlData.baseUrl}${signedUrlData.key}`,
    key: signedUrlData.key,
  };
};

export const createScreenshotPreviewUrl = async (
  pngBlob: Blob,
): Promise<string> => {
  return URL.createObjectURL(pngBlob);
};

export const uploadPngToSignedUrl = async (
  uploadUrl: string,
  pngBlob: Blob,
): Promise<void> => {
  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "image/png",
    },
    body: pngBlob,
  });

  if (!response.ok) {
    throw new Error(`S3 upload failed with status ${response.status}`);
  }
};

export const uploadAskDoubtScreenshotInBackground = async (
  uploadUrl: string,
  pngBlob: Blob,
): Promise<void> => {
  await uploadPngToSignedUrl(uploadUrl, pngBlob);
};

export const createScreenshotPngBlob = async (
  screenshotDataUrl: string,
): Promise<Blob> => convertDataUrlToPngBlob(screenshotDataUrl);
