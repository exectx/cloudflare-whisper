import { createServerFn } from "@tanstack/react-start";
import { getWebRequest } from "@tanstack/react-start/server";
import { getBindings } from "~/utils/bindings";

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
    const env = getBindings();
    const request = getWebRequest();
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
        colo: request.cf?.colo ?? "dev-mode",
      };
    } catch (error) {
      console.error("Transcription error:", error);

      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
        clientTempId,
        colo: request.cf?.colo ?? "dev-mode",
      };
    }
  });
