import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const { data: room, error } = await supabase.from("rooms").select("id,host_id,access,invite_code,status").eq("id", id).maybeSingle();
  if (error || !room || room.status !== "open") return NextResponse.json({ error: "Room not found or closed." }, { status: 404 });
  if (room.host_id !== user.id) {
    if (room.access === "invite" && body.invite_code !== room.invite_code) return NextResponse.json({ error: "This room requires a valid invite code." }, { status: 403 });
    if (room.access === "friends") {
      const { data: friendship } = await supabase.from("friend_requests").select("id").eq("status", "accepted").or(`and(sender_id.eq.${user.id},recipient_id.eq.${room.host_id}),and(sender_id.eq.${room.host_id},recipient_id.eq.${user.id})`).maybeSingle();
      if (!friendship) return NextResponse.json({ error: "This room is only open to the host's friends." }, { status: 403 });
    }
  }
  const { error: joinError } = await supabase.from("room_members").upsert({ room_id: id, user_id: user.id, role: room.host_id === user.id ? "host" : "member" }, { onConflict: "room_id,user_id" });
  if (joinError) return NextResponse.json({ error: joinError.message }, { status: 400 });
  return NextResponse.json({ joined: true, room_id: id });
}
