"use client";

import { useState } from "react";
import { LiveKitRoom, RoomAudioRenderer, VideoConference } from "@livekit/components-react";
import { Mic, Video } from "lucide-react";

type Props = { roomId: string };

export default function RoomCallPanel({ roomId }: Props) {
  const [token, setToken] = useState("");
  const [serverUrl, setServerUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function startCall() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/rooms/${roomId}/livekit-token`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not start the call.");
      setToken(data.token);
      setServerUrl(data.serverUrl);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not start the call.");
    } finally {
      setLoading(false);
    }
  }

  if (token && serverUrl) {
    return <section className="room-call-panel active">
      <div className="room-call-heading"><div><span className="room-call-live"/> <strong>Room call is active</strong></div><span>Voice · Video</span></div>
      <LiveKitRoom token={token} serverUrl={serverUrl} connect={true} audio={true} video={true} onDisconnected={() => { setToken(""); setServerUrl(""); }}>
        <VideoConference />
        <RoomAudioRenderer />
      </LiveKitRoom>
    </section>;
  }

  return <section className="room-call-panel">
    <div className="room-call-copy"><div className="room-call-icon"><Video size={18}/><Mic size={16}/></div><div><strong>Be in the room together</strong><p>Turn on your mic and camera to talk while the movie plays.</p></div></div>
    <button className="room-call-start" onClick={startCall} disabled={loading}>{loading ? "Connecting…" : "Start voice & video"}</button>
    {error && <p className="room-call-error">{error}</p>}
  </section>;
}
