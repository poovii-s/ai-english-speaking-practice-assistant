/**
 * Checks whether a dedicated acoustic speech assessment service (e.g., Azure Speech Pronunciation Assessment)
 * is configured. Never fabricates pronunciation scores using an LLM.
 *
 * Note: Browser MediaRecorder captures WebM/Opus audio, whereas Azure Speech Pronunciation Assessment
 * requires PCM/WAV transcoding (e.g., via ffmpeg) and direct Azure Speech REST/SDK integration.
 * Until that transcoding pipeline is provisioned, speaking evaluations honestly use transcript-based feedback.
 */
export function getPronunciationCapability(): {
  configured: boolean;
  provider: string | null;
  limitationNotice: string;
} {
  const azureKey = process.env.AZURE_SPEECH_KEY?.trim();
  const azureRegion = process.env.AZURE_SPEECH_REGION?.trim();

  if (azureKey && azureRegion) {
    return {
      configured: false,
      provider: "azure_speech",
      limitationNotice:
        "Azure Speech credentials are present, but server-side PCM/WAV audio transcoding (ffmpeg) is not installed in this environment. Transcript-based speaking feedback on grammar, vocabulary, sentence structure, and fluency indicators is provided instead.",
    };
  }

  return {
    configured: false,
    provider: null,
    limitationNotice:
      "Acoustic pronunciation scoring is unavailable because no dedicated speech assessment service (e.g., Azure Speech Pronunciation Assessment with PCM/WAV audio transcoding) is configured. Transcript-based speaking feedback on grammar, vocabulary, sentence structure, and fluency indicators is provided instead.",
  };
}
