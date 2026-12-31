import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const { data: room, error } = await supabase.from("rooms").select("id,host_id,name,access,status,created_at,invite_code").eq("id", id).maybeSingle();
  if (error || !room || room.status !== "open") return NextResponse.json({ error: "Join this room to continue.", access: "unknown", room_name: "this room" }, { status: 403 });
  const { data: membership } = await supabase.from("room_members").select("role").eq("room_id", id).eq("user_id", user.id).maybeSingle();
  if (!membership) return NextResponse.json({ error: "Join this room to continue.", access: room.access, room_name: room.name }, { status: 403 });
  const { data: members } = await supabase.from("room_members").select("user_id,role,joined_at").eq("room_id", id).order("joined_at", { ascending: true });
  return NextResponse.json({
    room: { id: room.id, host_id: room.host_id, name: room.name, access: room.access, status: room.status, invite_code: room.host_id === user.id ? room.invite_code : null },
    members: members ?? [],
    user_id: user.id
  });
}
