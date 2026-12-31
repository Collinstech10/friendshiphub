import { NextResponse } from "next/server";

export const revalidate = 1800;

type ProviderItem = { provider_id: number; provider_name: string; logo_path?: string | null };

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) return NextResponse.json({ error: "Movie availability is not configured." }, { status: 503 });
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: "Invalid movie ID." }, { status: 400 });
  const region = (new URL(request.url).searchParams.get("region") || "NG").toUpperCase();
  if (!/^[A-Z]{2}$/.test(region)) return NextResponse.json({ error: "Invalid region." }, { status: 400 });
  try {
    const response = await fetch(`https://api.themoviedb.org/3/movie/${id}/watch/providers`, {
      headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
      next: { revalidate: 1800 }
    });
    if (!response.ok) return NextResponse.json({ error: "Could not retrieve streaming availability." }, { status: response.status === 401 ? 502 : 503 });
    const payload = await response.json();
    const country = payload.results?.[region];
    const types = ["flatrate", "rent", "buy"] as const;
    const providers = types.flatMap(type => (country?.[type] ?? []).map((item: ProviderItem) => ({
      id: item.provider_id,
      name: item.provider_name,
      logo: item.logo_path ? `https://image.tmdb.org/t/p/w92${item.logo_path}` : null,
      type
    })));
    return NextResponse.json({
      region,
      providers,
      link: country?.link ?? null,
      attribution: "This product uses the TMDB API but is not endorsed or certified by TMDB."
    });
  } catch {
    return NextResponse.json({ error: "Could not reach streaming availability service." }, { status: 502 });
  }
}
