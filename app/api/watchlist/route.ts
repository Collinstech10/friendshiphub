import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await supabase.from("watchlist").select("content_id,title,poster_url,created_at").eq("user_id", user.id).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ watchlist: data });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const contentId = typeof body.content_id === "string" ? body.content_id.slice(0, 120) : "";
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 160) : "";
  const posterUrl = typeof body.poster_url === "string" ? body.poster_url.slice(0, 1000) : "";
  if (!contentId || !title) return NextResponse.json({ error: "A movie title is required." }, { status: 400 });
  const { data, error } = await supabase.from("watchlist").upsert({ user_id: user.id, content_id: contentId, title, poster_url: posterUrl }, { onConflict: "user_id,content_id" }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ item: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const contentId = new URL(request.url).searchParams.get("content_id");
  if (!contentId) return NextResponse.json({ error: "A movie ID is required." }, { status: 400 });
  const { error } = await supabase.from("watchlist").delete().eq("user_id", user.id).eq("content_id", contentId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ removed: true });
}
