"use client";

import { useEffect, useRef, useState } from "react";
import { Headphones, Mic, MicOff, Radio, ShieldCheck, Volume2 } from "lucide-react";
import type { AiStatus } from "@/lib/ai/types";

type RealtimeVoiceControlProps = {
  onStatusChange?: (status: AiStatus) => void;
  onFeedEntry?: (entry: RealtimeFeedEntry) => void;
  variant?: "panel" | "compact";
};

type RealtimeFeedEntry = {
  role: "user" | "assistant" | "system";
  content: string;
  metadata?: Record<string, unknown>;
};

type RealtimeState = "idle" | "connecting" | "live" | "blocked" | "error";

type RealtimeEvent = {
  type?: string;
  item_id?: string;
  transcript?: string;
  text?: string;
  delta?: string;
  item?: {
    role?: "user" | "assistant" | "system";
    content?: Array<{ transcript?: string; text?: string }>;
  };
  response?: {
    output?: Array<{ content?: Array<{ transcript?: string; text?: string }> }>;
  };
  error?: { message?: string };
};

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

export function RealtimeVoiceControl({ onStatusChange, onFeedEntry, variant = "panel" }: RealtimeVoiceControlProps) {
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const respondedUtterancesRef = useRef<Set<string>>(new Set());
  const [state, setState] = useState<RealtimeState>("idle");
  const [statusText, setStatusText] = useState("Requires OpenAI quota.");
  const [lastSignal, setLastSignal] = useState("No live session yet.");
  const [sessionEvents, setSessionEvents] = useState<Array<{ id: string; message: string }>>([]);
  const [micLevel, setMicLevel] = useState(0);
  const [openAiReady, setOpenAiReady] = useState<boolean | null>(null);

  const isLive = state === "live" || state === "connecting";
  const micIsOn = state === "live";

  useEffect(() => {
    let active = true;

    async function checkOpenAi() {
      try {
        const response = await fetch("/api/system/status", { cache: "no-store" });
        const systemStatus = (await response.json()) as { openAiConnected?: boolean; openAiDetail?: string };
        if (!active) return;
        const connected = Boolean(systemStatus.openAiConnected);
        setOpenAiReady(connected);
        setStatusText(connected ? "OpenAI connected. Live voice is ready." : systemStatus.openAiDetail || "OpenAI is not connected.");
      } catch {
        if (!active) return;
        setOpenAiReady(false);
        setStatusText("Could not verify OpenAI connection.");
      }
    }

    void checkOpenAi();
    return () => {
      active = false;
    };
  }, []);

  async function startSession() {
    if (isLive) {
      stopSession("Live Leo voice stopped.");
      return;
    }

    setState("connecting");
    setStatusText("Checking OpenAI Realtime voice availability...");
    setLastSignal("OpenAI Realtime voice requires OpenAI quota.");
    onStatusChange?.("listening");

    try {
      const statusResponse = await fetch("/api/system/status", { cache: "no-store" });
      const systemStatus = (await statusResponse.json()) as { openAiConnected?: boolean; openAiDetail?: string };
      setOpenAiReady(Boolean(systemStatus.openAiConnected));

      if (!systemStatus.openAiConnected) {
        setState("blocked");
        setStatusText("OpenAI blocked.");
        setLastSignal(systemStatus.openAiDetail || "OpenAI Realtime is not connected.");
        onStatusChange?.("idle");
        return;
      }

      setStatusText("Requesting microphone for live Leo voice...");
      setLastSignal("Preparing WebRTC voice channel.");

      const localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      localStreamRef.current = localStream;
      startMicMeter(localStream);

      const peerConnection = new RTCPeerConnection();
      peerConnectionRef.current = peerConnection;
      peerConnection.addTransceiver("audio", { direction: "recvonly" });

      peerConnection.onconnectionstatechange = () => {
        const connectionState = peerConnection.connectionState;
        setLastSignal(`WebRTC state: ${connectionState}`);

        if (connectionState === "connected") {
          setState("live");
          setStatusText("Leo is listening live. Pause when you finish; he will answer without interrupting.");
          onStatusChange?.("listening");
        }

        if (connectionState === "failed" || connectionState === "disconnected") {
          setState("error");
          setStatusText("Live voice connection dropped. Stop and start the session again.");
          onStatusChange?.("idle");
        }
      };

      peerConnection.ontrack = (event) => {
        const [remoteStream] = event.streams;

        if (remoteAudioRef.current && remoteStream) {
          remoteAudioRef.current.srcObject = remoteStream;
          void remoteAudioRef.current.play().catch(() => {
            setLastSignal("Browser blocked audio playback. Click the page once, then restart voice.");
          });
        }
      };

      localStream.getAudioTracks().forEach((track) => peerConnection.addTrack(track, localStream));

      const dataChannel = peerConnection.createDataChannel("oai-events");
      dataChannelRef.current = dataChannel;
      dataChannel.onopen = () => {
        appendEvent("Realtime data channel opened.");
      };
      dataChannel.onmessage = (event) => {
        const realtimeSummary = summarizeRealtimeEvent(event.data);
        appendEvent(realtimeSummary.message);

        if (realtimeSummary.feedEntry) {
          onFeedEntry?.(realtimeSummary.feedEntry);
          void persistRealtimeFeedEntry(realtimeSummary.feedEntry);
        }

        const completedUtterance = getCompletedUserUtterance(event.data);
        if (completedUtterance && !respondedUtterancesRef.current.has(completedUtterance.key)) {
          respondedUtterancesRef.current.add(completedUtterance.key);
          dataChannel.send(JSON.stringify({ type: "response.create" }));
        }
      };

      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);

      if (!offer.sdp) {
        throw new Error("Browser did not create a WebRTC SDP offer.");
      }

      const response = await fetch("/api/realtime/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/sdp",
        },
        body: offer.sdp,
      });

      if (!response.ok) {
        const errorBody = (await response.json().catch(() => null)) as { error?: string; detail?: string } | null;
        const errorMessage = errorBody?.error || "OpenAI Realtime session failed.";
        setState(response.status === 503 ? "blocked" : "error");
        setStatusText(errorMessage);
        setLastSignal(errorBody?.detail ? trimDetail(errorBody.detail) : "No realtime answer SDP received.");
        onStatusChange?.("idle");
        cleanupConnection();
        return;
      }

      const answerSdp = await response.text();
      await peerConnection.setRemoteDescription({ type: "answer", sdp: answerSdp });
      setStatusText("Leo live voice is connecting. Speak after the status turns live.");
      appendEvent("Realtime answer received.");
    } catch (error) {
      setState("error");
      setStatusText(error instanceof Error ? error.message : "Live voice failed before connecting.");
      setLastSignal("No external action executed.");
      onStatusChange?.("idle");
      cleanupConnection();
    }
  }

  function stopSession(message = "Live Leo voice stopped.") {
    cleanupConnection();
    setState("idle");
    setStatusText(message);
    setLastSignal("Session closed locally.");
    onStatusChange?.("idle");
  }

  function cleanupConnection() {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    void audioContextRef.current?.close().catch(() => undefined);
    audioContextRef.current = null;
    analyserRef.current = null;
    setMicLevel(0);

    dataChannelRef.current?.close();
    dataChannelRef.current = null;
    respondedUtterancesRef.current.clear();
    peerConnectionRef.current?.close();
    peerConnectionRef.current = null;
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;

    if (remoteAudioRef.current) {
      remoteAudioRef.current.pause();
      remoteAudioRef.current.srcObject = null;
    }
  }

  function appendEvent(message: string) {
    setSessionEvents((current) => [{ id: crypto.randomUUID(), message }, ...current].slice(0, 4));
    setLastSignal(message);
  }

  function startMicMeter(stream: MediaStream) {
    const AudioContextCtor = window.AudioContext || (window as WindowWithWebkitAudio).webkitAudioContext;
    if (!AudioContextCtor) {
      setLastSignal("Mic connected, but this browser cannot show input level.");
      return;
    }

    const audioContext = new AudioContextCtor();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;
    audioContext.createMediaStreamSource(stream).connect(analyser);
    audioContextRef.current = audioContext;
    analyserRef.current = analyser;

    const samples = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) {
        const centered = sample - 128;
        sum += centered * centered;
      }
      const rms = Math.sqrt(sum / samples.length);
      const level = Math.min(100, Math.round((rms / 42) * 100));
      setMicLevel(level);
      animationFrameRef.current = requestAnimationFrame(tick);
    };

    tick();
  }

  if (variant === "compact") {
    return (
      <div className={`henry-home-voice is-${state}`}>
        <button
          type="button"
          onClick={startSession}
          aria-label={isLive ? "Stop talking to LEO" : "Talk to LEO"}
          className="henry-mic-button"
        >
          {isLive ? <MicOff className="size-5" /> : <Mic className="size-5" />}
          <span className="henry-mic-ripple" aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <strong>{compactTitle(state)}</strong>
          <p className="truncate">
            {state === "idle"
              ? openAiReady === null
                ? "Checking OpenAI..."
                : openAiReady
                  ? "OpenAI connected · tap the mic and talk."
                  : statusText
              : statusText}
          </p>
        </div>
        <span className={`henry-provider-light ${openAiReady ? "is-ready" : ""}`} title={openAiReady ? "OpenAI connected" : "OpenAI connection pending"} aria-label={openAiReady ? "OpenAI connected" : "OpenAI connection pending"} />
        <div className="henry-mini-level" aria-hidden="true">
          {Array.from({ length: 9 }).map((_, index) => (
            <span
              key={index}
              style={{ height: `${state === "live" ? Math.max(4, Math.min(22, micLevel * (0.22 + index * 0.08))) : 4}px` }}
            />
          ))}
        </div>
        <audio ref={remoteAudioRef} autoPlay />
      </div>
    );
  }

  return (
    <section className="glass-panel rounded-xl border-amber-300/20 bg-black/55 p-4">
      <audio ref={remoteAudioRef} autoPlay />
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="size-4 text-amber-200" />
            <h2 className="text-sm font-semibold uppercase tracking-[0.22em] text-amber-100">LEO live voice</h2>
          </div>
          <p className="mt-1 text-xs leading-5 text-zinc-400">{statusText}</p>
        </div>
        <button
          type="button"
          onClick={startSession}
          aria-label={isLive ? "Turn microphone off" : "Turn microphone on"}
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-amber-300/40 bg-amber-300/15 text-amber-100 shadow-[0_0_28px_rgba(250,204,21,0.28)] transition hover:bg-amber-300/24"
        >
          {isLive ? <MicOff className="size-5" /> : <Mic className="size-5" />}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[10px] uppercase tracking-[0.13em] text-zinc-300">
        <StatusChip icon={<Headphones className="size-3" />} label={stateLabel(state)} />
        <StatusChip icon={<Volume2 className="size-3" />} label="Live response" />
        <StatusChip icon={<ShieldCheck className="size-3" />} label="Server key only" />
      </div>

      <div className="mt-3 rounded-lg border border-amber-300/15 bg-black/55 p-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] uppercase tracking-[0.16em] text-amber-200">Mic input</p>
          <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-400">{micLevel > 8 ? "Hearing you" : micIsOn ? "Listening" : "Mic off"}</p>
        </div>
        <div className="mt-3 flex h-10 items-end gap-1">
          {Array.from({ length: 28 }).map((_, index) => {
            const threshold = ((index + 1) / 28) * 100;
            const active = micIsOn && micLevel >= threshold;
            const height = 18 + Math.round(Math.sin(index * 0.72) * 10 + (index % 5) * 4);
            return (
              <span
                key={index}
                className={`w-full rounded-full transition-all ${active ? "bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,0.55)]" : "bg-zinc-900"}`}
                style={{ height: micIsOn ? `${Math.max(8, height)}px` : "4px" }}
              />
            );
          })}
        </div>
        <button
          type="button"
          onClick={startSession}
          className={`mt-3 w-full rounded-md border px-3 py-2 text-sm font-semibold transition ${
            isLive
              ? "border-red-300/25 bg-red-400/10 text-red-100 hover:border-red-200/45"
              : "border-amber-300/30 bg-amber-300/15 text-amber-50 hover:border-amber-200/50"
          }`}
        >
          {isLive ? "Turn mic off" : "Turn mic on and talk to LEO"}
        </button>
      </div>

      <div className="mt-3 rounded-lg border border-amber-300/15 bg-black/55 p-3">
        <p className="text-[11px] uppercase tracking-[0.16em] text-amber-200">Signal</p>
        <p className="mt-1 text-xs text-zinc-300">{lastSignal}</p>
      </div>

      {sessionEvents.length ? (
        <div className="mt-3 grid gap-1 text-xs text-zinc-400">
          {sessionEvents.map((event) => (
            <p key={event.id} className="truncate rounded-md border border-zinc-700/45 bg-black/45 px-2 py-1">
              {event.message}
            </p>
          ))}
        </div>
      ) : null}

      {state === "blocked" ? (
        <p className="mt-3 text-xs text-amber-200">
          Waiting only on `OPENAI_API_KEY` in `.env.local`. Do not paste the key into chat.
        </p>
      ) : null}
    </section>
  );
}

function StatusChip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="flex items-center justify-center gap-1 rounded-lg border border-zinc-600/40 bg-black/45 px-2 py-2">
      {icon}
      {label}
    </span>
  );
}

function stateLabel(state: RealtimeState) {
  const labels: Record<RealtimeState, string> = {
    idle: "Idle",
    connecting: "Connecting",
    live: "Live",
    blocked: "Key needed",
    error: "Error",
  };

  return labels[state];
}

function summarizeRealtimeEvent(rawData: string): {
  message: string;
  feedEntry?: {
    role: "user" | "assistant" | "system";
    content: string;
    metadata?: Record<string, unknown>;
  };
} {
  try {
    const event = JSON.parse(rawData) as RealtimeEvent;
    const type = event.type || "realtime.event";

    if (event.error?.message) {
      return {
        message: `Realtime error: ${event.error.message}`,
        feedEntry: { role: "system", content: event.error.message, metadata: { type } },
      };
    }

    const transcript = extractTranscript(event);

    if (transcript) {
      const isUser = type.includes("input_audio") || event.item?.role === "user";
      const role = isUser ? "user" : "assistant";

      return {
        message: `${role === "user" ? "You" : "Leo"}: ${transcript}`,
        feedEntry: { role, content: transcript, metadata: { type } },
      };
    }

    if (event.text) {
      return {
        message: `Leo: ${event.text}`,
        feedEntry: { role: "assistant", content: event.text, metadata: { type } },
      };
    }

    return { message: event.type ? `Realtime event: ${event.type}` : "Realtime event received." };
  } catch {
    return { message: "Realtime event received." };
  }
}

function extractTranscript(event: RealtimeEvent) {
  return (
    event.transcript ||
    event.text ||
    event.item?.content?.map((content) => content.transcript || content.text).filter(Boolean).join(" ").trim() ||
    event.response?.output
      ?.flatMap((output) => output.content ?? [])
      .map((content) => content.transcript || content.text)
      .filter(Boolean)
      .join(" ")
      .trim() ||
    ""
  );
}

async function persistRealtimeFeedEntry(entry: { role: "user" | "assistant" | "system"; content: string; metadata?: Record<string, unknown> }) {
  await fetch("/api/codex/feed", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      role: entry.role,
      content: entry.content,
      source: "voice",
      channel: "realtime_voice",
      metadata: entry.metadata,
    }),
  }).catch(() => undefined);
}

function trimDetail(detail: string) {
  return detail.length > 360 ? `${detail.slice(0, 360)}...` : detail;
}

function getCompletedUserUtterance(rawData: string) {
  try {
    const event = JSON.parse(rawData) as RealtimeEvent;
    if (event.type !== "conversation.item.input_audio_transcription.completed") return null;
    const transcript = event.transcript?.trim();
    if (!transcript) return null;
    return {
      key: event.item_id || transcript,
      transcript,
    };
  } catch {
    return null;
  }
}

function compactTitle(state: RealtimeState) {
  const labels: Record<RealtimeState, string> = {
    idle: "Talk to LEO",
    connecting: "Opening live voice",
    live: "LEO is listening",
    blocked: "Voice needs attention",
    error: "Voice connection failed",
  };

  return labels[state];
}
