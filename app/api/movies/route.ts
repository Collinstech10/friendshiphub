import { NextResponse } from "next/server";

export const revalidate = 300;

const TMDB_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p";

function movieGenres(ids: number[] = []) {
  const genres: Record<number, string> = {
    28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy",
    80: "Crime", 99: "Documentary", 18: "Drama", 10751: "Family",
    14: "Fantasy", 36: "History", 27: "Horror", 10402: "Music",
    9648: "Mystery", 10749: "Romance", 878: "Sci-fi", 10770: "TV Movie",
    53: "Thriller", 10752: "War", 37: "Western"
  };
  return ids.map(id => genres[id]).filter(Boolean).slice(0, 3);
}

export async function GET(request: Request) {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) {
    return NextResponse.json(
      { error: "Movie discovery is not configured yet. Add TMDB_READ_ACCESS_TOKEN to the Vercel project environment.", configured: false },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim().slice(0, 100);
  const page = Math.max(1, Math.min(10, Number(searchParams.get("page") ?? 1) || 1));
  const endpoint = query
    ? `${TMDB_BASE}/search/movie?query=${encodeURIComponent(query)}&include_adult=false&page=${page}`
    : `${TMDB_BASE}/trending/movie/week?page=${page}`;

  try {
    const response = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
      next: { revalidate: 300 }
    });
    if (!response.ok) {
      return NextResponse.json({ error: response.status === 401 ? "TMDB rejected the API token." : "TMDB movie service is temporarily unavailable." }, { status: response.status === 401 ? 502 : 503 });
    }
    const payload = await response.json();
    const movies = (payload.results ?? []).map((item: {
      id: number; title?: string; original_title?: string; overview?: string;
      poster_path?: string | null; backdrop_path?: string | null;
      release_date?: string; vote_average?: number; genre_ids?: number[];
    }) => ({
      id: item.id,
      title: item.title ?? item.original_title ?? "Untitled",
      description: item.overview ?? "",
      poster: item.poster_path ? `${IMAGE_BASE}/w500${item.poster_path}` : null,
      backdrop: item.backdrop_path ? `${IMAGE_BASE}/w1280${item.backdrop_path}` : null,
      year: item.release_date?.slice(0, 4) ?? "",
      rating: typeof item.vote_average === "number" ? Number(item.vote_average.toFixed(1)) : null,
      genres: movieGenres(item.genre_ids)
    }));

    return NextResponse.json({
      movies,
      page: payload.page ?? page,
      totalPages: payload.total_pages ?? 1,
      source: "TMDB",
      attribution: "This product uses the TMDB API but is not endorsed or certified by TMDB."
    });
  } catch {
    return NextResponse.json({ error: "Could not reach the movie service. Please try again." }, { status: 502 });
  }
}
