import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const peer = new URL(request.url).searchParams.get("with");
  if (!peer) return NextResponse.json({ error: "A conversation user is required." }, { status: 400 });
  const { data, error } = await supabase.from("messages").select("id,sender_id,recipient_id,body,created_at,read_at").or(`and(sender_id.eq.${user.id},recipient_id.eq.${peer}),and(sender_id.eq.${peer},recipient_id.eq.${user.id})`).order("created_at", { ascending: true }).limit(100);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ messages: data });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const recipientId = typeof body.recipient_id === "string" ? body.recipient_id : "";
  const message = typeof body.body === "string" ? body.body.trim() : "";
  if (!recipientId || recipientId === user.id || !message || message.length > 4000) return NextResponse.json({ error: "Invalid message." }, { status: 400 });
  const { data, error } = await supabase.from("messages").insert({ sender_id: user.id, recipient_id: recipientId, body: message }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ message: data }, { status: 201 });
}
