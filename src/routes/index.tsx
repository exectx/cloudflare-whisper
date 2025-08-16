import { useState, useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { transcribeAudio } from "~/utils/transcription";

type TranscriptionRequest = {
  id: string;
  fileName: string;
  fileSize: number;
  status: "pending" | "failed" | "completed";
  attempts: number;
  lastError?: string | null;
  transcription?: string;
  latency?: number;
  colo?: string;
  createdAt: number;
  audioBlob?: Blob;
};

const STORAGE_KEY = "cloudflare-whisper:transcriptions";

function TranscriptionApp() {
  const [requests, setRequests] = useState<TranscriptionRequest[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(
    null,
  );
  const transcribeFn = useServerFn(transcribeAudio);
  const audioChunks = useRef<Blob[]>([]);

  // Load persisted requests from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Filter out audioBlob when loading from storage (can't persist Blob)
        const withoutBlobs = parsed.map((req: any) => ({
          ...req,
          audioBlob: undefined,
        }));
        setRequests(withoutBlobs);
      }
    } catch (e) {
      console.warn("Failed to load persisted requests", e);
    }
  }, []);

  // Persist requests whenever they change
  useEffect(() => {
    try {
      // Don't persist audioBlob (can't serialize)
      const withoutBlobs = requests.map(({ audioBlob, ...req }) => req);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutBlobs));
    } catch (e) {
      console.warn("Failed to persist requests", e);
    }
  }, [requests]);

  function makeId() {
    return `req:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`;
  }

  function formatFileSize(bytes: number) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }

  function formatLatency(ms: number) {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  }

  function formatTime(timestamp: number) {
    return new Date(timestamp).toLocaleTimeString();
  }

  async function handleFileUpload(file: File) {
    const id = makeId();
    const newRequest: TranscriptionRequest = {
      id,
      fileName: file.name,
      fileSize: file.size,
      status: "pending",
      attempts: 1,
      lastError: null,
      createdAt: Date.now(),
      audioBlob: file,
    };

    // Add optimistically to the list
    setRequests((prev) => [newRequest, ...prev]);

    // Call the transcription function
    await executeTranscription(newRequest);
  }

  async function executeTranscription(request: TranscriptionRequest) {
    if (!request.audioBlob) {
      setRequests((prev) =>
        prev.map((req) =>
          req.id === request.id
            ? {
                ...req,
                status: "failed",
                lastError:
                  "Audio file no longer available. Please upload again.",
              }
            : req,
        ),
      );
      return;
    }

    const startTime = Date.now();

    try {
      // Convert the blob/file to base64 on the client side
      const arrayBuffer = await request.audioBlob.arrayBuffer();
      const base64Audio = btoa(
        new Uint8Array(arrayBuffer).reduce(
          (data, byte) => data + String.fromCharCode(byte),
          "",
        ),
      );

      const result = await transcribeFn({
        data: {
          audioData: base64Audio,
          clientTempId: request.id,
          fileName: request.fileName,
        },
      });

      const totalLatency = Date.now() - startTime;

      if (result?.success) {
        setRequests((prev) =>
          prev.map((req) =>
            req.id === request.id
              ? {
                  ...req,
                  status: "completed" as const,
                  transcription: result.transcription,
                  latency: totalLatency,
                  colo: result.colo as string,
                  lastError: null,
                }
              : req,
          ),
        );
      } else {
        setRequests((prev) =>
          prev.map((req) =>
            req.id === request.id
              ? {
                  ...req,
                  status: "failed",
                  lastError: result?.error ?? "Server error",
                  latency: totalLatency,
                }
              : req,
          ),
        );
      }
    } catch (err) {
      const totalLatency = Date.now() - startTime;
      setRequests((prev) =>
        prev.map((req) =>
          req.id === request.id
            ? {
                ...req,
                status: "failed",
                lastError: (err as Error).message,
                latency: totalLatency,
              }
            : req,
        ),
      );
    }
  }

  async function handleRetry(request: TranscriptionRequest) {
    // Update status to pending and increment attempts
    setRequests((prev) =>
      prev.map((req) =>
        req.id === request.id
          ? {
              ...req,
              status: "pending",
              attempts: req.attempts + 1,
              lastError: null,
            }
          : req,
      ),
    );

    await executeTranscription(request);
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);

      audioChunks.current = [];

      recorder.ondataavailable = (event) => {
        audioChunks.current.push(event.data);
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunks.current, { type: "audio/webm" });
        const file = new File([audioBlob], `recording-${Date.now()}.webm`, {
          type: "audio/webm",
        });
        handleFileUpload(file);

        // Clean up
        stream.getTracks().forEach((track) => track.stop());
        setMediaRecorder(null);
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (err) {
      console.error("Error starting recording:", err);
      alert("Could not access microphone. Please check permissions.");
    }
  }

  function stopRecording() {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
      setIsRecording(false);
    }
  }

  function clearHistory() {
    setRequests([]);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <div className="min-h-screen bg-blue-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-full mb-4">
            <svg
              className="w-8 h-8 text-white"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Cloudflare Whisper
          </h1>
          <p className="text-lg text-gray-600">
            High-quality speech-to-text transcription powered by Cloudflare
            Workers AI
          </p>
        </div>

        {/* Upload Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 mb-8">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-gray-900 mb-6">
              Upload Audio or Record
            </h2>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-6">
              {/* File Upload */}
              <label className="relative cursor-pointer group">
                <input
                  type="file"
                  accept="audio/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                />
                <div className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all duration-200 shadow-md group-hover:shadow-lg transform group-hover:scale-105">
                  <svg
                    className="w-5 h-5 mr-2"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Upload Audio File
                </div>
              </label>

              <div className="text-gray-400 font-medium">or</div>

              {/* Record Button */}
              <button
                onClick={isRecording ? stopRecording : startRecording}
                className={`flex items-center px-6 py-3 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105 ${
                  isRecording
                    ? "bg-red-600 hover:bg-red-700 text-white"
                    : "bg-blue-600 hover:bg-blue-700 text-white"
                }`}
              >
                {isRecording ? (
                  <>
                    <div className="w-5 h-5 mr-2 bg-white rounded-sm"></div>
                    Stop Recording
                  </>
                ) : (
                  <>
                    <svg
                      className="w-5 h-5 mr-2"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 715 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Start Recording
                  </>
                )}
              </button>
            </div>

            {isRecording && (
              <div className="flex items-center justify-center text-red-600 animate-pulse">
                <div className="w-3 h-3 bg-red-600 rounded-full mr-2 animate-pulse"></div>
                Recording in progress...
              </div>
            )}

            <p className="text-sm text-gray-500">
              Supports MP3, WAV, OGG, M4A, and other common audio formats
            </p>
          </div>
        </div>

        {/* Transcriptions History */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
          <div className="px-8 py-6 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-2xl font-semibold text-gray-900">
              Transcription History
            </h2>
            {requests.length > 0 && (
              <button
                onClick={clearHistory}
                className="text-sm text-gray-500 hover:text-red-600 transition-colors duration-200"
              >
                Clear History
              </button>
            )}
          </div>

          <div className="p-8">
            {requests.length === 0 ? (
              <div className="text-center py-12">
                <svg
                  className="w-16 h-16 text-gray-300 mx-auto mb-4"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
                    clipRule="evenodd"
                  />
                </svg>
                <p className="text-lg text-gray-500 mb-2">
                  No transcriptions yet
                </p>
                <p className="text-sm text-gray-400">
                  Upload an audio file or start recording to get started
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {requests.map((request) => (
                  <div
                    key={request.id}
                    className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow duration-200"
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-gray-900 truncate">
                            {request.fileName}
                          </h3>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              request.status === "completed"
                                ? "bg-green-100 text-green-800"
                                : request.status === "failed"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {request.status === "pending" && (
                              <svg
                                className="animate-spin -ml-1 mr-1 h-3 w-3"
                                fill="none"
                                viewBox="0 0 24 24"
                              >
                                <circle
                                  className="opacity-25"
                                  cx="12"
                                  cy="12"
                                  r="10"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                ></circle>
                                <path
                                  className="opacity-75"
                                  fill="currentColor"
                                  d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                ></path>
                              </svg>
                            )}
                            {request.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <span>{formatFileSize(request.fileSize)}</span>
                          <span>{formatTime(request.createdAt)}</span>
                          {request.latency && (
                            <span className="text-blue-600 font-medium">
                              ⚡ {formatLatency(request.latency)}
                            </span>
                          )}
                          {request.colo && (
                            <span className="text-green-600 font-medium">
                              🌍 {request.colo}
                            </span>
                          )}
                          {request.attempts > 1 && (
                            <span className="text-orange-600">
                              Attempt {request.attempts}
                            </span>
                          )}
                        </div>
                      </div>

                      {request.status === "failed" && request.audioBlob && (
                        <button
                          onClick={() => handleRetry(request)}
                          className="ml-4 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105 flex items-center"
                        >
                          <svg
                            className="w-4 h-4 mr-1"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z"
                              clipRule="evenodd"
                            />
                          </svg>
                          Retry
                        </button>
                      )}
                    </div>

                    {/* Content */}
                    {request.status === "failed" && request.lastError && (
                      <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-start">
                          <svg
                            className="w-5 h-5 text-red-400 mt-0.5 mr-3 flex-shrink-0"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <div>
                            <h4 className="text-sm font-medium text-red-800 mb-1">
                              Transcription failed
                            </h4>
                            <p className="text-sm text-red-700">
                              {request.lastError}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {request.transcription && (
                      <div className="bg-gray-50 rounded-lg p-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                          Transcription:
                        </h4>
                        <p className="text-gray-900 leading-relaxed">
                          {request.transcription}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/")({
  component: TranscriptionApp,
});
