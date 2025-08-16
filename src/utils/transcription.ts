import { createServerFn } from "@tanstack/react-start";
import { getBindings } from "~/utils/bindings";

export const transcribeAudio = createServerFn({ 
  method: "POST" 
})
  .validator((data: FormData) => {
    const audioBlob = data.get('audio') as Blob;
    if (!audioBlob) {
      throw new Error('No audio file provided');
    }
    return audioBlob;
  })
  .handler(async ({ data: audioBlob }) => {
    try {
      const env = getBindings();
      
      // Convert blob to array buffer and then to base64
      const arrayBuffer = await audioBlob.arrayBuffer();
      const base64Audio = Buffer.from(arrayBuffer).toString('base64');
      
      // Call Cloudflare Workers AI Whisper model
      const response = await env.AI.run("@cf/openai/whisper-large-v3-turbo", {
        audio: base64Audio,
      });

      if (!response?.text) {
        throw new Error("Failed to transcribe audio content.");
      }

      return { 
        success: true, 
        transcription: response.text 
      };
    } catch (error) {
      console.error('Transcription error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error occurred' 
      };
    }
  });
