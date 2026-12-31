import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const inviteCode = typeof body.invite_code === "string" ? body.invite_code.trim().toUpperCase() : null;
  const { data, error } = await supabase.rpc("join_room", {
    p_room_id: id,
    p_invite_code: inviteCode,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 403 });
  return NextResponse.json({ joined: true, room_id: data });
}
