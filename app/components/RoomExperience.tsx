"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import RoomCallPanel from "@/app/components/RoomCallPanel";
import { ArrowLeft, Copy, Film, LockKeyhole, MessageCircle, Play, Pause, Send, Share2, Users, Maximize, RotateCcw, ExternalLink } from "lucide-react";

type Room = { id: string; host_id: string; name: string; access: string; status: string; invite_code?: string | null };
type RoomMessage = { id: string; room_id: string; sender_id: string; body: string; created_at: string };

function formatPlayerTime(value: number) {
  if (!Number.isFinite(value) || value < 0) return "0:00";
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default function RoomExperience() {
  const params = useParams<{ id: string }>();
  const roomId = params.id;
  const supabase = useRef(createClient()).current;
  const video = useRef<HTMLVideoElement>(null);
  const playerShell = useRef<HTMLDivElement>(null);
  const remoteUpdate = useRef(false);
  const [room, setRoom] = useState<Room | null>(null);
  const [userId, setUserId] = useState("");
  const [members, setMembers] = useState<{ user_id: string; role: string }[]>([]);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [source, setSource] = useState("");
  const [sourceDraft, setSourceDraft] = useState("");
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoError, setVideoError] = useState("");
  const [selectedMovie, setSelectedMovie] = useState<{ id?: number | string; videoUrl?: string; sourceUrl?: string; title: string; genre: string; year: string; rating: string; image: string; description: string } | null>(null);
  const [inviteCode, setInviteCode] = useState("");
  const [providers, setProviders] = useState<{ name: string; logo: string | null; type: string; url: string }[]>([]);
  const [providerLink, setProviderLink] = useState("");
  const [providerLoading, setProviderLoading] = useState(false);
  const [providerError, setProviderError] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [needsJoin, setNeedsJoin] = useState(false);
  const [joinAccess, setJoinAccess] = useState("unknown");
  const [joinName, setJoinName] = useState("this room");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const roomUrl = typeof window !== "undefined" ? window.location.href.split("?")[0] : "";
  const inviteUrl = roomUrl && room?.invite_code ? `${roomUrl}?invite=${encodeURIComponent(room.invite_code)}` : roomUrl;
  const shareText = room ? `Join me in "${room.name}" on VYBORA 🍿` : "Join my VYBORA movie room 🍿";

  const loadRoom = useCallback(async () => {
    const response = await fetch(`/api/rooms/${roomId}`, { cache: "no-store" });
    const data = await response.json();
    if (response.ok) {
      setRoom(data.room); setMembers(data.members ?? []); setUserId(data.user_id); setNeedsJoin(false);
    } else if (response.status === 403) {
      setNeedsJoin(true); setJoinAccess(data.access ?? "invite"); setJoinName(data.room_name ?? "this room");
    } else setError(data.error ?? "Could not open this room.");
  }, [roomId]);

  const loadMessages = useCallback(async () => {
    const response = await fetch(`/api/rooms/${roomId}/messages`, { cache: "no-store" });
    const data = await response.json();
    if (response.ok) {
      const rows = (data.messages ?? []) as RoomMessage[];
      for (const item of rows) {
        if (!item.body.startsWith("__vybora_event__:")) continue;
        try {
          const event = JSON.parse(item.body.slice("__vybora_event__:".length));
          if (event.type === "movie_selected" && event.movie?.title) { setSelectedMovie(event.movie); if (typeof event.movie.videoUrl === "string") { setSource(event.movie.videoUrl); setSourceDraft(""); } }
        } catch {}
      }
      setMessages(rows.filter(item => !item.body.startsWith("__vybora_event__:")));
    }
  }, [roomId]);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("invite");
    if (code) setInviteCode(code.toUpperCase());
    void loadRoom();
  }, [loadRoom]);

  useEffect(() => {
    if (!room) return;
    void loadMessages();
    const channel = supabase.channel(`vybora-room-${roomId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "room_messages", filter: `room_id=eq.${roomId}` }, payload => {
        const message = payload.new as RoomMessage;
        if (message.body.startsWith("__vybora_event__:")) {
          try {
            const event = JSON.parse(message.body.slice("__vybora_event__:".length));
            if (event.type === "source" && typeof event.url === "string") setSource(event.url);
            if (event.type === "movie_selected" && event.movie?.title) { setSelectedMovie(event.movie); if (typeof event.movie.videoUrl === "string") setSource(event.movie.videoUrl); }
            if (event.type === "playback" && video.current) {
              remoteUpdate.current = true;
              if (typeof event.time === "number") video.current.currentTime = event.time;
              if (event.paused) video.current.pause();
              else void video.current.play().catch(() => {});
              window.setTimeout(() => { remoteUpdate.current = false; }, 500);
            }
            if (event.type === "member_joined") void loadRoom();
          } catch {}
          return;
        }
        setMessages(current => current.some(item => item.id === message.id) ? current : [...current, message]);
      }).subscribe();
    const refresh = window.setInterval(() => { void loadRoom(); }, 12000);
    return () => { window.clearInterval(refresh); void supabase.removeChannel(channel); };
  }, [room, roomId, loadMessages, loadRoom, supabase]);

  async function joinRoom(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    const response = await fetch(`/api/rooms/${roomId}/join`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ invite_code: inviteCode.trim() || null }) });
    const data = await response.json(); setBusy(false);
    if (!response.ok) setError(data.error ?? "Could not join room.");
    else { await loadRoom(); }
  }

  async function sendChat(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    setBusy(true);
    const response = await fetch(`/api/rooms/${roomId}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: draft.trim() }) });
    const data = await response.json(); setBusy(false);
    if (!response.ok) setError(data.error ?? "Message could not be sent.");
    else { setMessages(current => [...current, data.message]); setDraft(""); }
  }

  async function broadcast(payload: object) {
    await fetch(`/api/rooms/${roomId}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: "__vybora_event__:" + JSON.stringify(payload) }) });
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch { setError("Copy was blocked by your browser. Use the WhatsApp share option instead."); }
  }

  async function setMovieSource(event: React.FormEvent) {
    event.preventDefault();
    const url = sourceDraft.trim();
    if (!/^https?:\/\//i.test(url)) { setError("Paste a valid https:// or http:// video URL."); return; }
    setSource(url); setError("");
    await broadcast({ type: "source", url });
  }

  useEffect(() => {
    if (typeof selectedMovie?.id !== "number") return;
    const controller = new AbortController();
    setProviderLoading(true); setProviderError(""); setProviders([]); setProviderLink("");
    fetch(`/api/movies/${selectedMovie.id}/providers?region=NG`, { signal: controller.signal })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Could not load streaming availability.");
        setProviders(payload.providers ?? []); setProviderLink(payload.link ?? "");
      })
      .catch(err => { if (!controller.signal.aborted) setProviderError(err instanceof Error ? err.message : "Could not load providers."); })
      .finally(() => { if (!controller.signal.aborted) setProviderLoading(false); });
    return () => controller.abort();
  }, [selectedMovie?.id]);

  const isHost = room?.host_id === userId;
  if (needsJoin) return <main className="room-experience"><section className="room-gate"><LockKeyhole size={28}/><h1>Join {joinName}</h1><p>{joinAccess === "friends" ? "This room is for friends. Join to enter the movie date." : joinAccess === "invite" ? "Enter the invite code shared by the host. If you opened an invite link, the code is already filled in." : "If the host shared an invite code, enter it. For friends-only rooms, leave it blank."}</p><form onSubmit={joinRoom}>{joinAccess !== "friends" && <input value={inviteCode} onChange={e => setInviteCode(e.target.value.toUpperCase())} placeholder="INVITE CODE" autoCapitalize="characters" required={joinAccess === "invite"}/>}<button disabled={busy || (joinAccess === "invite" && !inviteCode.trim())}>{busy ? "Joining…" : "Join room"}</button></form>{error && <p className="room-error">{error}</p>}</section></main>;
  if (!room) return <main className="room-experience"><p>{error || "Opening your room…"}</p></main>;

  return <main className="room-experience">
    <header className="room-experience-head"><a href="/"><ArrowLeft size={17}/> Back to VYBORA</a><div><span className="room-live-dot"/> LIVE ROOM</div><span><Users size={15}/> {members.length} here</span></header>
    <div className="room-experience-grid">
      <section className="room-player-area">
        <div className="room-experience-title"><div><small>YOUR PEOPLE · MOVIE DATE</small><h1>{room.name}</h1><p>One screen, one moment, together.</p></div><span className="room-role">{isHost ? "HOST" : "GUEST"}</span></div>
        <section className="room-invite-card">
          <div className="room-invite-heading"><div><span className="room-invite-icon"><Share2 size={18}/></span><div><strong>Bring your people</strong><small>Share this room so your friends can join.</small></div></div><span className="room-invite-count"><Users size={14}/> {members.length} here</span></div>
          <div className="room-invite-actions"><button type="button" onClick={copyInvite}><Copy size={16}/>{copied ? "Copied!" : "Copy invite link"}</button><a href={`https://wa.me/?text=${encodeURIComponent(shareText + " " + inviteUrl)}`} target="_blank" rel="noreferrer"><MessageCircle size={16}/> Share on WhatsApp</a><button type="button" onClick={() => setInviteOpen(value => !value)}>{inviteOpen ? "Hide invite code" : "Show invite code"}</button></div>
          {inviteOpen && <div className="room-invite-code"><span>ROOM INVITE CODE</span><strong>{room.invite_code || (room.access === "friends" ? "Friends-only room" : "Invite code unavailable")}</strong><small>{room.access === "friends" ? "Friends must sign in and be connected to you on VYBORA." : "Your friend can enter this code after opening the room link."}</small></div>}
        </section>
        {selectedMovie && <section className="room-selected-film">
          <img src={selectedMovie.image} alt="" />
          <div><small>TONIGHT'S PICK</small><h2>{selectedMovie.title}</h2><p>{selectedMovie.genre} · {selectedMovie.year} · ★ {selectedMovie.rating}</p><span>{selectedMovie.description}</span></div>
        </section>}
        <div className="real-player vybora-player" ref={playerShell}>
          {source ? <>
            <video ref={video} src={source} playsInline preload="metadata"
              onLoadedMetadata={() => { setDuration(video.current?.duration || 0); setVideoBusy(false); setVideoError(""); }}
              onTimeUpdate={() => setCurrentTime(video.current?.currentTime || 0)}
              onWaiting={() => setVideoBusy(true)} onCanPlay={() => setVideoBusy(false)}
              onPlaying={() => { setPlaying(true); setVideoBusy(false); }}
              onPlay={() => { setPlaying(true); if (!remoteUpdate.current && video.current) void broadcast({ type: "playback", paused: false, time: video.current.currentTime }); }}
              onPause={() => { setPlaying(false); if (!remoteUpdate.current && video.current) void broadcast({ type: "playback", paused: true, time: video.current.currentTime }); }}
              onSeeked={() => { setCurrentTime(video.current?.currentTime || 0); if (!remoteUpdate.current && video.current) void broadcast({ type: "playback", paused: video.current.paused, time: video.current.currentTime }); }}
              onError={() => { setVideoBusy(false); setVideoError("This video link could not be played. Try a direct MP4 or WebM URL."); }} />
            {videoBusy && <div className="vybora-player-loading"><span className="vybora-spinner"/> Loading video…</div>}
            {videoError && <div className="vybora-player-error">{videoError}</div>}
            <div className="vybora-player-controls">
              <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={() => { const el = video.current; if (!el) return; if (el.paused) void el.play().catch(() => setVideoError("Playback was blocked. Tap play again.")); else el.pause(); }}>{playing ? <Pause size={19}/> : <Play size={19}/>}</button>
              <span className="vybora-time">{formatPlayerTime(currentTime)}</span>
              <input aria-label="Seek video" type="range" min="0" max={duration || 0} step="0.1" value={Math.min(currentTime, duration || 0)} onChange={e => { const value = Number(e.target.value); if (video.current) { video.current.currentTime = value; setCurrentTime(value); } }} />
              <span className="vybora-time">{formatPlayerTime(duration)}</span>
              <button type="button" aria-label="Restart video" onClick={() => { if (video.current) { video.current.currentTime = 0; void video.current.play().catch(() => {}); } }}><RotateCcw size={17}/></button>
              <button type="button" aria-label="Fullscreen" onClick={() => { if (playerShell.current?.requestFullscreen) void playerShell.current.requestFullscreen(); }}><Maximize size={17}/></button>
            </div>
          </> : <div className="real-player-empty">{selectedMovie && <img src={selectedMovie.image} alt="" />}<Film size={36}/><strong>{selectedMovie ? "Your movie is selected." : "Your movie date starts here."}</strong><span>{isHost ? "Add a video link to sync it with everyone in this room." : "Waiting for the host to choose a video."}</span></div>}
        </div>
        {typeof selectedMovie?.id === "number" && <section className="room-watch-providers">
          <div className="room-watch-providers-head"><div><small>WHERE TO WATCH IN NIGERIA</small><h3>Watch {selectedMovie.title}</h3></div><span>REGION · NG</span></div>
          {providerLoading ? <p className="room-provider-state">Checking streaming availability…</p> :
            providerError ? <p className="room-provider-state">{providerError}</p> :
            providers.length ? <div className="room-provider-list">{providers.map((provider, index) => <a key={provider.name + provider.type + index} href={provider.url} target="_blank" rel="noreferrer">
              {provider.logo ? <img src={provider.logo} alt="" /> : <span className="room-provider-placeholder">{provider.name.slice(0,1)}</span>}
              <span><strong>{provider.name}</strong><small>{provider.type === "flatrate" ? "Subscription" : provider.type === "rent" ? "Rent" : "Buy"}</small></span><ExternalLink size={15}/>
            </a>)}</div> :
            <p className="room-provider-state">TMDB has no streaming provider listing for this movie in Nigeria right now. Availability may change.</p>}
          {providerLink && <a className="room-provider-more" href={providerLink} target="_blank" rel="noreferrer">See all listed options <ExternalLink size={13}/></a>}
          <p className="room-provider-disclaimer">Availability is provided by TMDB. VYBORA does not stream or host these films. Open a provider to watch on its service, then return here to hang out with your friends.</p>
        </section>}
        {isHost && <details className="room-own-source"><summary>Have your own authorised video file? Load a direct link</summary><form className="room-source-form" onSubmit={setMovieSource}><label>VIDEO SOURCE URL<input value={sourceDraft} onChange={e => setSourceDraft(e.target.value)} placeholder="Direct MP4/WebM link you have permission to use"/></label><button><Play size={15}/> Load for everyone</button></form><p className="room-source-note">Only use a video URL you own or are licensed to share. Streaming subscriptions cannot be embedded here.</p></details>}
        <RoomCallPanel roomId={roomId} />
        <div className="room-member-strip">{members.map(member => <span key={member.user_id} className="room-member-pill"><i/>{member.user_id === userId ? "You" : member.role === "host" ? "Host" : "Guest"}</span>)}</div>
        {error && <p className="room-error">{error}</p>}
      </section>
      <aside className="room-chat-area"><div className="room-chat-title"><div><MessageCircle size={17}/><strong>Room chat</strong></div><small>Talk while you watch</small></div><div className="room-chat-messages">{messages.map(message => <article key={message.id} className={message.sender_id === userId ? "room-chat-message mine" : "room-chat-message"}><small>{message.sender_id === userId ? "You" : "Room member"}</small><p>{message.body}</p></article>)}</div><form className="room-chat-compose" onSubmit={sendChat}><input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Say something…"/><button disabled={busy || !draft.trim()} aria-label="Send message"><Send size={17}/></button></form></aside>
    </div>
  </main>;
}
