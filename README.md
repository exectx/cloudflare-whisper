# Cloudflare Whisper Transcription App

A voice transcription web application built with TanStack Start and deployed on Cloudflare Workers, powered by Cloudflare Workers AI's Whisper-large-v3-turbo model.

## Features

- 🎤 **Voice Recording**: Record audio directly in the browser
- 🤖 **AI Transcription**: Powered by Cloudflare Workers AI Whisper-large-v3-turbo
- ⚡ **Serverless**: Deployed on Cloudflare Workers for global edge performance
- 🎨 **Modern UI**: Clean, responsive interface built with Tailwind CSS
- 🔄 **Real-time Updates**: Live recording indicators and transcription status

## Tech Stack

- **Frontend**: TanStack Start (React-based full-stack framework)
- **Backend**: Cloudflare Workers with Workers AI
- **AI Model**: `@cf/openai/whisper-large-v3-turbo`
- **Styling**: Tailwind CSS
- **Build Tool**: Vite
- **Package Manager**: pnpm

## Development

### Prerequisites

- Node.js 18+
- pnpm
- Cloudflare account with Workers AI access

### Local Development

1. **Clone and install dependencies**:

   ```bash
   git clone <your-repo>
   cd cloudflare-whisper
   pnpm install
   ```

2. **Start development server**:

   ```bash
   pnpm run dev
   ```

3. **Open in browser**:
   Navigate to `http://localhost:3000`

### Building for Production

```bash
pnpm run build
```

## Deployment

### Deploy to Cloudflare Workers

1. **Authenticate with Cloudflare**:

   ```bash
   npx wrangler login
   ```

2. **Deploy the application**:
   ```bash
   pnpm run deploy
   ```

### Configuration

The app is configured via `wrangler.jsonc`:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "cloudflare-whisper-app",
  "main": ".output/server/index.mjs",
  "compatibility_date": "2025-08-15",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": ".output/public",
  },
  "observability": {
    "enabled": true,
  },
  "ai": {
    "binding": "AI",
  },
}
```

## How It Works

1. **Audio Recording**: Uses the browser's `MediaRecorder` API to capture audio
2. **Server Function**: Audio is sent to a TanStack Start server function
3. **AI Processing**: Server function calls Cloudflare Workers AI with the Whisper model
4. **Transcription**: Returns the transcribed text to the frontend
5. **Display**: Shows the transcription result to the user

## Project Structure

```
src/
├── routes/
│   └── index.tsx          # Main transcription interface
├── utils/
│   ├── bindings.ts        # Cloudflare bindings helper
│   └── transcription.ts   # Server function for AI transcription
└── ...
```

## Key Files

- **`src/routes/index.tsx`**: Main UI component with recording and transcription logic
- **`src/utils/transcription.ts`**: Server function that handles Whisper AI integration
- **`src/utils/bindings.ts`**: Helper for accessing Cloudflare bindings in development and production
- **`wrangler.jsonc`**: Cloudflare Workers configuration
- **`vite.config.ts`**: Vite configuration with Cloudflare Workers compatibility

## Scripts

- `pnpm run dev` - Start development server
- `pnpm run build` - Build for production
- `pnpm run deploy` - Build and deploy to Cloudflare Workers
- `pnpm run cf-typegen` - Generate TypeScript types for Cloudflare bindings
