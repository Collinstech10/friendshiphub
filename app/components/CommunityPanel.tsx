"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { UserPlus, MessageCircle, Send, Check, X, Search, Users, Plus, Film, ArrowLeft, RefreshCw } from "lucide-react";

type Profile = { id: string; username: string; display_name: string; avatar_url: string | null; bio?: string | null };
type Request = { id: string; sender_id: string; recipient_id: string; status: string; sender: Profile | null; recipient: Profile | null };
type Room = { id: string; host_id: string; name: string; access: string; invite_code: string | null; created_at: string };
type Message = { id: string; sender_id: string; recipient_id: string; body: string; created_at: string };

export default function CommunityPanel({ section, onNavigate }: { section: "Friends" | "Messages" | "Rooms"; onNavigate: (section: string) => void }) {
  const supabase = useMemo(() => createClient(), []);
  const [me, setMe] = useState("");
  const [requests, setRequests] = useState<Request[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selected, setSelected] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [username, setUsername] = useState("");
  const [draft, setDraft] = useState("");
  const [roomName, setRoomName] = useState("Movie night");
  const [roomAccess, setRoomAccess] = useState("friends");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadFriends = useCallback(async () => {
    const res = await fetch("/api/friends", { cache: "no-store" });
    const data = await res.json();
    if (res.ok) setRequests(data.requests ?? []);
    else setError(data.error ?? "Could not load friends.");
  }, []);

  const loadRooms = useCallback(async () => {
    const res = await fetch("/api/rooms", { cache: "no-store" });
    const data = await res.json();
    if (res.ok) setRooms(data.rooms ?? []);
    else setError(data.error ?? "Could not load rooms.");
  }, []);

  const loadMessages = useCallback(async (peer: string) => {
    const res = await fetch(`/api/messages?with=${encodeURIComponent(peer)}`, { cache: "no-store" });
    const data = await res.json();
    if (res.ok) setMessages(data.messages ?? []);
    else setError(data.error ?? "Could not load messages.");
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(({ data }) => { if (alive && data.user) setMe(data.user.id); });
    if (section === "Friends" || section === "Messages") loadFriends();
    if (section === "Rooms") loadRooms();
    return () => { alive = false; };
  }, [section, loadFriends, loadRooms, supabase]);

  useEffect(() => {
    if (!selected || section !== "Messages") return;
    loadMessages(selected.id);
    const channel = supabase.channel(`dm-${[me, selected.id].sort().join("-")}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, payload => {
        const incoming = payload.new as Message;
        if ((incoming.sender_id === me && incoming.recipient_id === selected.id) ||
            (incoming.sender_id === selected.id && incoming.recipient_id === me)) {
          setMessages(current => current.some(m => m.id === incoming.id) ? current : [...current, incoming]);
        }
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [selected, section, me, loadMessages, supabase]);

  const friends = requests.filter(r => r.status === "accepted").map(r => r.sender_id === me ? r.recipient : r.sender).filter((p): p is Profile => Boolean(p));
  const incoming = requests.filter(r => r.status === "pending" && r.recipient_id === me);

  async function addFriend(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setSuccess("");
    const res = await fetch("/api/friends", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username }) });
    const data = await res.json(); setBusy(false);
    if (!res.ok) setError(data.error ?? "Could not send request.");
    else { setSuccess("Friend request sent."); setUsername(""); await loadFriends(); }
  }

  async function respond(id: string, status: "accepted" | "declined") {
    setError("");
    const res = await fetch("/api/friends", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    const data = await res.json();
    if (!res.ok) setError(data.error ?? "Could not update request.");
    else await loadFriends();
  }

  async function sendMessage(e: FormEvent) {
    e.preventDefault();
    if (!selected || !draft.trim()) return;
    setBusy(true); setError("");
    const res = await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recipient_id: selected.id, body: draft.trim() }) });
    const data = await res.json(); setBusy(false);
    if (!res.ok) setError(data.error ?? "Message failed to send.");
    else { setMessages(current => [...current, data.message]); setDraft(""); }
  }

  async function createRoom(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setSuccess("");
    const res = await fetch("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: roomName, access: roomAccess }) });
    const data = await res.json(); setBusy(false);
    if (!res.ok) setError(data.error ?? "Could not create room.");
    else { window.location.assign(`/rooms/${data.room.id}`); }
  }

  const heading = section === "Friends" ? "Your people." : section === "Messages" ? "Say something." : "Make a room.";
  const sub = section === "Friends" ? "Find your friends and bring them into VYBORA." : section === "Messages" ? "Private conversations with your people." : "Create a real room and invite your friends to join.";
  return <div className="content community-content">
    <div className="community-heading"><div><div className="eyebrow">YOUR SPACE · {section.toUpperCase()}</div><h1>{heading}</h1><p>{sub}</p></div><button className="outline-button" onClick={() => section === "Rooms" ? loadRooms() : loadFriends()}><RefreshCw size={14}/> Refresh</button></div>
    {error && <div className="community-alert error">{error}</div>}{success && <div className="community-alert success">{success}</div>}
    {section === "Friends" && <div className="community-grid"><section className="community-card"><div className="community-card-title"><UserPlus size={18}/> Add a friend</div><form className="community-form" onSubmit={addFriend}><label>USERNAME<input value={username} onChange={e => setUsername(e.target.value)} placeholder="their_username" minLength={3} maxLength={24}/></label><button className="primary-button" disabled={busy || !username.trim()}>{busy ? "Sending…" : "Send request"}</button></form><p className="community-hint">They need a VYBORA account before you can connect.</p></section><section className="community-card"><div className="community-card-title"><Users size={18}/> Friend requests <span>{incoming.length}</span></div>{incoming.length ? incoming.map(r => <div className="community-person" key={r.id}><span className="community-avatar">{(r.sender?.display_name ?? "?")[0]}</span><div><strong>{r.sender?.display_name ?? "VYBORA user"}</strong><small>@{r.sender?.username ?? "unknown"}</small></div><button className="mini-action accept" onClick={() => respond(r.id,"accepted")}><Check size={15}/></button><button className="mini-action" onClick={() => respond(r.id,"declined")}><X size={15}/></button></div>) : <div className="community-empty">No pending requests right now.</div>}</section><section className="community-card community-wide"><div className="community-card-title"><Users size={18}/> Your friends <span>{friends.length}</span></div>{friends.length ? friends.map(p => <div className="community-person" key={p.id}><span className="community-avatar">{(p.display_name || p.username)[0].toUpperCase()}</span><div><strong>{p.display_name || p.username}</strong><small>@{p.username}</small></div><button className="mini-action accept" onClick={() => { setSelected(p); onNavigate("Messages"); }}><MessageCircle size={15}/></button></div>) : <div className="community-empty">Your friend list is empty. Send a request above to get started.</div>}</section></div>}
    {section === "Messages" && <div className="messenger-layout"><aside className="community-card conversation-list"><div className="community-card-title"><MessageCircle size={18}/> Conversations</div>{friends.length ? friends.map(p => <button className={selected?.id === p.id ? "conversation-person active" : "conversation-person"} key={p.id} onClick={() => setSelected(p)}><span className="community-avatar">{(p.display_name || p.username)[0].toUpperCase()}</span><span><strong>{p.display_name || p.username}</strong><small>@{p.username}</small></span></button>) : <div className="community-empty">Add a friend first to start messaging.</div>}</aside><section className="community-card conversation-view">{selected ? <><div className="conversation-top"><button className="mini-action back-mobile" onClick={() => setSelected(null)}><ArrowLeft size={16}/></button><span className="community-avatar">{(selected.display_name || selected.username)[0].toUpperCase()}</span><div><strong>{selected.display_name || selected.username}</strong><small>@{selected.username}</small></div></div><div className="conversation-messages">{messages.map(m => <div className={m.sender_id === me ? "bubble mine" : "bubble"} key={m.id}><p>{m.body}</p><small>{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small></div>)}</div><form className="conversation-compose" onSubmit={sendMessage}><input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Write a message…"/><button disabled={busy || !draft.trim()} aria-label="Send message"><Send size={16}/></button></form></> : <div className="community-empty centered">Choose a friend to open your conversation.</div>}</section></div>}
    {section === "Rooms" && <div className="community-grid"><section className="community-card"><div className="community-card-title"><Film size={18}/> Create a watch room</div><form className="community-form room-create-form" onSubmit={createRoom}><label>ROOM NAME<input value={roomName} onChange={e => setRoomName(e.target.value)} maxLength={80}/></label><label>ROOM ACCESS<select value={roomAccess} onChange={e => setRoomAccess(e.target.value)}><option value="friends">Friends only</option><option value="invite">Invite code only</option></select></label><button className="primary-button" disabled={busy || roomName.trim().length < 2}>{busy ? "Creating…" : "Create room"} <Plus size={15}/></button></form></section><section className="community-card"><div className="community-card-title"><Film size={18}/> Open rooms <span>{rooms.length}</span></div>{rooms.length ? rooms.map(r => <div className="community-person" key={r.id}><span className="community-avatar"><Film size={16}/></span><div><strong>{r.name}</strong><small>{r.access === "invite" ? "Invite only" : "Friends"} · {new Date(r.created_at).toLocaleDateString()}</small></div><button className="mini-action accept" onClick={() => window.location.assign(`/rooms/${r.id}`)}>Open</button>{r.invite_code && <button className="mini-action" onClick={() => navigator.clipboard?.writeText(r.invite_code!)} title="Copy invite code">Copy</button>}</div>) : <div className="community-empty">No open rooms yet. Create the first one.</div>}</section></div>}
  </div>;
}
