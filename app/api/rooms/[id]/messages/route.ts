import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const { data, error } = await supabase.from("room_messages").select("id,room_id,sender_id,body,created_at").eq("room_id", id).order("created_at", { ascending: true }).limit(150);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ messages: data });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const message = typeof body.body === "string" ? body.body.trim() : "";
  if (!message || message.length > 2000) return NextResponse.json({ error: "Message must be between 1 and 2,000 characters." }, { status: 400 });
  const { data, error } = await supabase.from("room_messages").insert({ room_id: id, sender_id: user.id, body: message }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ message: data }, { status: 201 });
}
