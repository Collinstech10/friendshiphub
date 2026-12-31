import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await supabase.from("profiles").select("id,username,display_name,avatar_url,bio,created_at").eq("id", user.id).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ profile: data });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const updates: Record<string, string> = {};
  if (typeof body.display_name === "string") updates.display_name = body.display_name.trim().slice(0, 60);
  if (typeof body.bio === "string") updates.bio = body.bio.trim().slice(0, 180);
  if (typeof body.avatar_url === "string") updates.avatar_url = body.avatar_url.slice(0, 1000);
  if (typeof body.username === "string") {
    const username = body.username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(username)) return NextResponse.json({ error: "Invalid username." }, { status: 400 });
    updates.username = username;
  }
  const { data, error } = await supabase.from("profiles").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", user.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ profile: data });
}
