import { NextResponse } from "next/server";

export const revalidate = 0;

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

async function getSpotifyToken() {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) return cachedToken;

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: "grant_type=client_credentials",
    cache: "no-store"
  });
  if (!response.ok) throw new Error("Spotify authentication failed");
  const payload = await response.json();
  cachedToken = payload.access_token as string;
  tokenExpiresAt = Date.now() + Number(payload.expires_in ?? 3600) * 1000;
  return cachedToken;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim().slice(0, 100);
  if (query.length < 2) {
    return NextResponse.json({ tracks: [], artists: [], albums: [], configured: Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET) });
  }

  if (!process.env.SPOTIFY_CLIENT_ID || !process.env.SPOTIFY_CLIENT_SECRET) {
    return NextResponse.json(
      { error: "Music search is not configured yet. Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to Vercel.", configured: false },
      { status: 503 }
    );
  }

  try {
    const token = await getSpotifyToken();
    if (!token) throw new Error("Spotify credentials are missing");
    const url = new URL("https://api.spotify.com/v1/search");
    url.searchParams.set("q", query);
    url.searchParams.set("type", "track,artist,album");
    url.searchParams.set("limit", "8");
    url.searchParams.set("market", "NG");

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store"
    });
    if (!response.ok) {
      return NextResponse.json({ error: response.status === 401 ? "Spotify authentication expired. Try again." : "Spotify search is temporarily unavailable." }, { status: response.status === 401 ? 502 : 503 });
    }
    const payload = await response.json();
    const tracks = (payload.tracks?.items ?? []).map((track: any) => ({
      id: track.id,
      name: track.name,
      artists: (track.artists ?? []).map((artist: any) => artist.name),
      album: track.album?.name ?? "",
      image: track.album?.images?.[0]?.url ?? null,
      durationMs: track.duration_ms,
      explicit: Boolean(track.explicit),
      spotifyUrl: track.external_urls?.spotify ?? null,
      uri: track.uri
    }));
    const artists = (payload.artists?.items ?? []).map((artist: any) => ({
      id: artist.id, name: artist.name, image: artist.images?.[0]?.url ?? null,
      spotifyUrl: artist.external_urls?.spotify ?? null
    }));
    const albums = (payload.albums?.items ?? []).map((album: any) => ({
      id: album.id, name: album.name,
      artists: (album.artists ?? []).map((artist: any) => artist.name),
      image: album.images?.[0]?.url ?? null,
      spotifyUrl: album.external_urls?.spotify ?? null
    }));

    return NextResponse.json({ tracks, artists, albums, source: "Spotify" });
  } catch {
    return NextResponse.json({ error: "Could not reach Spotify. Please try again." }, { status: 502 });
  }
}
