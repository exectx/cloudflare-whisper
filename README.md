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
    "directory": ".output/public"
  },
  "observability": {
    "enabled": true
  },
  "ai": {
    "binding": "AI"
  }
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

## Environment Support

- **Development**: Uses Wrangler's `getPlatformProxy()` for local Workers AI access
- **Production**: Uses native Cloudflare Workers environment bindings

## Browser Compatibility

- Requires modern browsers with `MediaRecorder` API support
- HTTPS required for microphone access in production

## License

MIT

## Editing and previewing the docs of TanStack projects locally

The documentations for all TanStack projects except for `React Charts` are hosted on [https://tanstack.com](https://tanstack.com), powered by this TanStack Router app.
In production, the markdown doc pages are fetched from the GitHub repos of the projects, but in development they are read from the local file system.

Follow these steps if you want to edit the doc pages of a project (in these steps we'll assume it's [`TanStack/form`](https://github.com/tanstack/form)) and preview them locally :

1. Create a new directory called `tanstack`.

```sh
mkdir tanstack
```

2. Enter the directory and clone this repo and the repo of the project there.

```sh
cd tanstack
git clone git@github.com:TanStack/tanstack.com.git
git clone git@github.com:TanStack/form.git
```

> [!NOTE]
> Your `tanstack` directory should look like this:
>
> ```
> tanstack/
>    |
>    +-- form/
>    |
>    +-- tanstack.com/
> ```

> [!WARNING]
> Make sure the name of the directory in your local file system matches the name of the project's repo. For example, `tanstack/form` must be cloned into `form` (this is the default) instead of `some-other-name`, because that way, the doc pages won't be found.

3. Enter the `tanstack/tanstack.com` directory, install the dependencies and run the app in dev mode:

```sh
cd tanstack.com
pnpm i
# The app will run on https://localhost:3000 by default
pnpm dev
```

4. Now you can visit http://localhost:3000/form/latest/docs/overview in the browser and see the changes you make in `tanstack/form/docs`.

> [!NOTE]
> The updated pages need to be manually reloaded in the browser.

> [!WARNING]
> You will need to update the `docs/config.json` file (in the project's repo) if you add a new doc page!
