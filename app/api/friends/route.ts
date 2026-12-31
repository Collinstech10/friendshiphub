import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await supabase.from("friend_requests").select("id,sender_id,recipient_id,status,created_at").or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ requests: data });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  if (!/^[a-z0-9_]{3,24}$/.test(username)) return NextResponse.json({ error: "Enter a valid username." }, { status: 400 });
  const { data: target } = await supabase.from("profiles").select("id").eq("username", username).maybeSingle();
  if (!target) return NextResponse.json({ error: "No VYBORA user found with that username." }, { status: 404 });
  if (target.id === user.id) return NextResponse.json({ error: "You cannot add yourself." }, { status: 400 });
  const { data, error } = await supabase.from("friend_requests").insert({ sender_id: user.id, recipient_id: target.id }).select().single();
  if (error) return NextResponse.json({ error: error.code === "23505" ? "A request already exists." : error.message }, { status: 400 });
  return NextResponse.json({ request: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  if (typeof body.id !== "string" || !["accepted", "declined"].includes(body.status)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { data, error } = await supabase.from("friend_requests").update({ status: body.status, updated_at: new Date().toISOString() }).eq("id", body.id).eq("recipient_id", user.id).eq("status", "pending").select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ request: data });
}
