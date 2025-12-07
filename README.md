# AI Dungeon Game MVP

A multiplayer AI-powered story game where players participate in voice calls, vote on actions, and experience an AI-generated narrative with voice narration.

## Features

- Firebase Authentication
- Host/Join game system
- WebRTC voice calls between players
- Browser-based speech recognition for transcription
- Azure OpenAI for action detection and story generation
- Real-time voting system
- ElevenLabs narrator voice
- WebSocket real-time updates

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Copy `.env.local.example` to `.env.local` and fill in your credentials:

```bash
cp .env.local.example .env.local
```

Required environment variables:
- Firebase Auth credentials
- Redis URL (Vercel Redis)
- Azure OpenAI endpoint and API key
- ElevenLabs API key
- WebSocket server URL (defaults to ws://localhost:3001)

### 3. Run the Development Server

Terminal 1 - Next.js app:
```bash
npm run dev
```

Terminal 2 - WebSocket server:
```bash
# Install ts-node if not already installed
npm install -g ts-node

# Run the WebSocket server
ts-node server/websocket-server.ts
```

Or compile and run:
```bash
npx tsc server/websocket-server.ts
node server/websocket-server.js
```

## Project Structure

- `app/` - Next.js app directory with pages and API routes
- `components/` - React components (VoiceCall, ActionVoting, etc.)
- `lib/` - Utility libraries (Firebase, Redis, Azure OpenAI, ElevenLabs, WebSocket)
- `server/` - WebSocket server
- `types/` - TypeScript type definitions

## Game Flow

1. User creates/joins a game
2. Players enter voice call
3. Conversation is transcribed using browser SpeechRecognition API
4. Transcription is sent to Azure OpenAI action agent
5. Actions are displayed and players vote
6. Winning action generates story continuation via Azure OpenAI
7. Story is converted to audio via ElevenLabs and played to all players
8. Process repeats

## MVP Limitations

- Basic WebRTC (no TURN server for complex networks)
- Simple transcription (browser SpeechRecognition API)
- Minimal error handling
- No game history/persistence beyond Redis
- WebSocket server must be run separately

## Deployment

For production:
1. Deploy Next.js app to Vercel
2. Set up Redis on Vercel
3. Run WebSocket server on a separate service (or use Vercel Realtime/Ably)
4. Configure environment variables on Vercel
