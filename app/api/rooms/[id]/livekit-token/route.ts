import { NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { createClient } from "@/lib/supabase/server";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to join the call." }, { status: 401 });

  const { id: roomId } = await context.params;
  const { data: membership, error } = await supabase
    .from("room_members")
    .select("role")
    .eq("room_id", roomId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !membership) {
    return NextResponse.json({ error: "Join this movie room before starting its call." }, { status: 403 });
  }

  const { data: room } = await supabase.from("rooms").select("id,status").eq("id", roomId).maybeSingle();
  if (!room || room.status !== "open") {
    return NextResponse.json({ error: "This movie room is no longer open." }, { status: 404 });
  }

  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  // LIVEKIT_URL is the canonical server-side setting; retain the legacy public name for compatibility.
  const serverUrl = process.env.LIVEKIT_URL || process.env.NEXT_PUBLIC_LIVEKIT_URL;
  if (!apiKey || !apiSecret || !serverUrl) {
    return NextResponse.json({
      error: "Voice and video are not configured yet. Add LIVEKIT_API_KEY, LIVEKIT_API_SECRET and LIVEKIT_URL to the Vercel project."
    }, { status: 503 });
  }

  if (!/^wss:\/\//i.test(serverUrl)) {
    return NextResponse.json({ error: "The LiveKit URL must start with wss://." }, { status: 503 });
  }

  try {
    const token = new AccessToken(apiKey, apiSecret, {
      identity: user.id,
      name: user.email ?? "VYBORA member",
      ttl: "1h",
    });
    token.addGrant({
      roomJoin: true,
      room: roomId,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    return NextResponse.json({ token: await token.toJwt(), serverUrl }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "VYBORA could not create a LiveKit access token. Check that the API key and secret belong to the same LiveKit project." }, { status: 503 });
  }
}
