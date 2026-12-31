"use client";

import { useState } from "react";
import { LiveKitRoom, RoomAudioRenderer, VideoConference } from "@livekit/components-react";
import { Mic, Video, Wifi, ShieldAlert, RefreshCw } from "lucide-react";

type Props = { roomId: string };

export default function RoomCallPanel({ roomId }: Props) {
  const [token, setToken] = useState("");
  const [serverUrl, setServerUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [connected, setConnected] = useState(false);

  async function startCall() {
    setLoading(true); setError(""); setConnected(false);
    setStatus("Checking microphone and camera permissions…");
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access needs a secure HTTPS connection. Open VYBORA in Chrome.");
      }
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        stream.getTracks().forEach(track => track.stop());
      } catch (reason) {
        const name = reason instanceof DOMException ? reason.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") throw new Error("Camera or microphone permission was denied. Tap the lock icon beside the browser address, allow Camera and Microphone, then retry.");
        if (name === "NotFoundError" || name === "DevicesNotFoundError") throw new Error("Your device camera or microphone could not be found.");
        if (name === "NotReadableError" || name === "TrackStartError") throw new Error("Your camera or microphone is busy in another app. Close other apps using it and retry.");
        throw new Error("VYBORA could not access your camera or microphone. Check browser permissions and retry.");
      }
      setStatus("Requesting secure room access…");
      const response = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/livekit-token`, { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? `Call setup failed (HTTP ${response.status}).`);
      if (!data.token || !data.serverUrl) throw new Error("The call server returned incomplete connection details.");
      if (!/^wss?:\/\//i.test(data.serverUrl)) throw new Error("The LiveKit URL must start with wss://.");
      setToken(data.token); setServerUrl(data.serverUrl); setStatus("Connecting to LiveKit…");
    } catch (reason) {
      setStatus(""); setError(reason instanceof Error ? reason.message : "Could not start the call. Please retry.");
    } finally { setLoading(false); }
  }

  function retry() {
    setToken(""); setServerUrl(""); setConnected(false); setError(""); setStatus("");
  }

  if (token && serverUrl) return <section className="room-call-panel active">
    <div className="room-call-heading"><div><span className="room-call-live"/> <strong>{connected ? "You're in the live call" : "Connecting to live call…"}</strong></div><span>Voice · Video</span></div>
    <LiveKitRoom token={token} serverUrl={serverUrl} connect audio video
      onConnected={() => { setConnected(true); setError(""); setStatus("Connected. Your camera and microphone are ready."); }}
      onError={(reason) => { setConnected(false); setError(reason?.message || "LiveKit could not connect. Check your internet and LiveKit server configuration."); setStatus(""); }}
      onDisconnected={() => { setConnected(false); setStatus("Disconnected from the live call."); }}
    >
      <VideoConference />
      <RoomAudioRenderer />
    </LiveKitRoom>
    {status && <p className="room-call-status"><Wifi size={13}/>{status}</p>}
    {error && <p className="room-call-error"><ShieldAlert size={14}/>{error}</p>}
    {!connected && <button type="button" className="room-call-start" onClick={retry}><RefreshCw size={15}/> Try connecting again</button>}
  </section>;

  return <section className="room-call-panel">
    <div className="room-call-copy"><div className="room-call-icon"><Video size={18}/><Mic size={16}/></div><div><strong>Be in the room together</strong><p>Allow camera and microphone access, then join the live call with everyone here.</p></div></div>
    <button className="room-call-start" onClick={startCall} disabled={loading}>{loading ? "Connecting…" : "Start voice & video"}</button>
    {status && <p className="room-call-status"><Wifi size={13}/>{status}</p>}
    {error && <p className="room-call-error"><ShieldAlert size={14}/>{error}</p>}
  </section>;
}
