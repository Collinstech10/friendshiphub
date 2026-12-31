# VYBORA

A cinematic social hangout platform for friends.

## Stack
- Next.js App Router + TypeScript
- React
- Lucide icons
- Vercel deployment target

## Local development
```bash
npm install
npm run dev
```

## V1 status
The current build is an interactive frontend prototype with a responsive dashboard, movie discovery cards, room creation flow, invite modal and local room chat state.

Real authentication, persistent friendships/messages, synchronized licensed playback, LiveKit voice/video and subscription billing are the next integration milestones. The movie panel is explicitly a preview and does not claim to stream a film.

## Environment variables (planned)
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- LIVEKIT_API_KEY (server only)
- LIVEKIT_API_SECRET (server only)
- NEXT_PUBLIC_LIVEKIT_URL
- PAYSTACK_SECRET_KEY (server only)
