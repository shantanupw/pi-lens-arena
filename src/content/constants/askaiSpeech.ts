// Azure Speech-to-Text configuration for AskAi (content script)

interface AskAiSpeechConfig {
  SPEECH_KEY: string;
  SPEECH_REGION: string;
  SPEECH_RECOGNITION_LANGUAGE: string;
}

const speechKey = process.env.PUBLIC_ASKAI_SPEECH_KEY;
const speechRegion = process.env.PUBLIC_ASKAI_SPEECH_REGION;
const speechLanguage =
  process.env.PUBLIC_ASKAI_SPEECH_LANGUAGE || "en-IN";

if (!speechKey || !speechRegion) {
  console.error("[AskAi STT] Missing speech config env vars", {
    hasKey: !!speechKey,
    hasRegion: !!speechRegion,
  });
}

export const ASKAI_SPEECH_CONFIG: AskAiSpeechConfig = {
  SPEECH_KEY: speechKey || "",
  SPEECH_REGION: speechRegion || "",
  SPEECH_RECOGNITION_LANGUAGE: speechLanguage,
};

