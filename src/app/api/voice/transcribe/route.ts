import { NextResponse } from "next/server";
import { getAIProvider } from "@/lib/ai/provider";
import { checkRateLimit } from "@/lib/auth/rateLimit";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const MAX_AUDIO_BYTES = 12 * 1024 * 1024; // 12 MB

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const rl = checkRateLimit(`voice-transcribe:${user.id}`, 20, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many transcription requests. Please wait a moment." },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const audioFile = formData.get("audio");

    if (!(audioFile instanceof File)) {
      return NextResponse.json({ error: "Audio file is required." }, { status: 400 });
    }
    if (audioFile.size === 0) {
      return NextResponse.json({ error: "Recorded audio is empty." }, { status: 400 });
    }
    if (audioFile.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: "Audio file exceeds the 12 MB size limit." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await audioFile.arrayBuffer());
    const provider = getAIProvider();
    const transcript = await provider.transcribeAudio({
      audioBase64: buffer.toString("base64"),
      mimeType: audioFile.type || "audio/webm",
    });

    if (!transcript) {
      return NextResponse.json(
        {
          error:
            "No clear speech was detected in the recording. Please try speaking closer to your microphone or edit the transcript manually.",
          code: "EMPTY_TRANSCRIPT",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      transcript,
      source: "gemini_audio",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
