"use client";

import { useState } from "react";
import { LiveKitRoom, RoomAudioRenderer, VideoConference } from "@livekit/components-react";
import { Mic, Video, Wifi, ShieldAlert } from "lucide-react";

type Props = { roomId: string };

export default function RoomCallPanel({ roomId }: Props) {
  const [token, setToken] = useState("");
  const [serverUrl, setServerUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  async function startCall() {
    setLoading(true);
    setError("");
    setStatus("Checking microphone and camera permissions…");
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        throw new Error("Your browser cannot access the camera here. Open VYBORA using its https:// address in Chrome.");
      }

      let permissionStream: MediaStream;
      try {
        permissionStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        permissionStream.getTracks().forEach(track => track.stop());
      } catch (reason) {
        const name = reason instanceof DOMException ? reason.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          throw new Error("Camera or microphone permission was blocked. In your browser, tap the lock icon beside the address, allow Camera and Microphone, then try again.");
        }
        if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          throw new Error("A camera or microphone was not found on this device.");
        }
        throw new Error("VYBORA could not access your camera or microphone. Check browser permissions and try again.");
      }

      setStatus("Connecting to your VYBORA room…");
      const response = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/livekit-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? `Call setup failed (HTTP ${response.status}).`);
      if (!data.token || !data.serverUrl) throw new Error("The call server returned incomplete connection details. Please try again.");
      if (!/^wss?:\/\//i.test(data.serverUrl)) throw new Error("The LiveKit server URL is invalid. It should start with wss://.");
      setToken(data.token);
      setServerUrl(data.serverUrl);
      setStatus("Joining the live call…");
    } catch (reason) {
      setStatus("");
      setError(reason instanceof Error ? reason.message : "Could not start the call. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleCallError(reason: Error) {
    setToken("");
    setServerUrl("");
    setStatus("");
    setError(reason?.message || "The connection to the voice and video server failed. Check your internet connection and try again.");
  }

  if (token && serverUrl) {
    return <section className="room-call-panel active">
      <div className="room-call-heading"><div><span className="room-call-live"/> <strong>Connecting to live call…</strong></div><span>Voice · Video</span></div>
      <LiveKitRoom
        token={token}
        serverUrl={serverUrl}
        connect={true}
        audio={true}
        video={true}
        onError={handleCallError}
        onDisconnected={() => { setToken(""); setServerUrl(""); setStatus(""); }}
      >
        <VideoConference />
        <RoomAudioRenderer />
      </LiveKitRoom>
    </section>;
  }

  return <section className="room-call-panel">
    <div className="room-call-copy"><div className="room-call-icon"><Video size={18}/><Mic size={16}/></div><div><strong>Be in the room together</strong><p>Allow camera and microphone access, then join the live call with everyone here.</p></div></div>
    <button className="room-call-start" onClick={startCall} disabled={loading}>
      {loading ? "Connecting…" : "Start voice & video"}
    </button>
    {status && <p className="room-call-status"><Wifi size={13}/>{status}</p>}
    {error && <p className="room-call-error"><ShieldAlert size={14}/>{error}</p>}
  </section>;
}
