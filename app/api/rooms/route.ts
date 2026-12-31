import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await supabase.from("rooms").select("id,host_id,name,access,status,created_at,invite_code").eq("status", "open").order("created_at", { ascending: false }).limit(30);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const rooms = (data ?? []).map(({ invite_code, ...room }) => ({
    ...room, invite_code: room.host_id === user.id ? invite_code : null
  }));
  return NextResponse.json({ rooms });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const access = body.access === "invite" ? "invite" : "friends";
  if (name.length < 2) return NextResponse.json({ error: "Room name must be at least 2 characters." }, { status: 400 });
  const { data: room, error } = await supabase.from("rooms").insert({ host_id: user.id, name, access }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const { error: memberError } = await supabase.from("room_members").insert({ room_id: room.id, user_id: user.id, role: "host" });
  if (memberError) {
    await supabase.from("rooms").delete().eq("id", room.id);
    return NextResponse.json({ error: memberError.message }, { status: 400 });
  }
  return NextResponse.json({ room }, { status: 201 });
}
