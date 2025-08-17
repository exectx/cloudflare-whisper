import { createServerFn } from "@tanstack/react-start";
import { setResponseStatus } from "@tanstack/react-start/server";
import { getWorkersContext } from "./context";

export const transcribeAudio = createServerFn({
  method: "POST",
})
  .validator((data: any) => {
    const { audioData, clientTempId, fileName } = data;
    if (!audioData) {
      throw new Error("No audio file provided");
    }
    return { audioData, clientTempId, fileName };
  })
  .handler(async ({ data }) => {
    const { audioData, clientTempId } = data;
    const { cf, env } = getWorkersContext();
    try {
      // audioData is already a base64 string from the client
      const response = await env.AI.run("@cf/openai/whisper-large-v3-turbo", {
        audio: audioData,
      });

      if (!response?.text) {
        throw new Error("Failed to transcribe audio content.");
      }

      return {
        success: true,
        transcription: response.text,
        clientTempId,
        colo: cf.colo ?? "DEV", // Use cf.colo for Cloudflare's colo information
      };
    } catch (error) {
      console.error("Transcription error:", error);
      setResponseStatus(500);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
        clientTempId,
        colo: cf.colo ?? "DEV",
      };
    }
  });
