import { NextResponse } from "next/server";
import { autonomyPolicySummary } from "@/lib/agent/autonomy-policy";
import { getBotConnectorStatuses } from "@/lib/bots/connectors";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { buildDailyBriefings, buildDashboardMetrics } from "@/lib/business/business-data";
import { getBusinessData } from "@/lib/business/data-store";
import { formatHenryIvProfileForPrompt } from "@/lib/profile/henry-profile";

export async function POST(request: Request) {
  const rateLimit = checkRateLimit("realtime-session", 10, 60_000);

  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "Realtime session rate limit exceeded." }, { status: 429 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      {
        error: "OpenAI Realtime is not connected. Waiting only on OPENAI_API_KEY.",
      },
      { status: 503 },
    );
  }

  const sdp = await request.text();

  if (!sdp.trim()) {
    return NextResponse.json({ error: "Missing WebRTC SDP offer." }, { status: 400 });
  }

  const formData = new FormData();
  formData.set("sdp", sdp);
  formData.set(
    "session",
    JSON.stringify({
      type: "realtime",
      model: process.env.OPENAI_REALTIME_MODEL || "gpt-realtime-2",
      instructions: await buildLeoInstructions(),
      audio: {
        input: {
          transcription: {
            model: process.env.OPENAI_TRANSCRIPTION_MODEL || "gpt-4o-mini-transcribe",
          },
          turn_detection: {
            type: "server_vad",
            silence_duration_ms: 900,
            create_response: false,
            interrupt_response: true,
          },
        },
        output: {
          voice: process.env.OPENAI_REALTIME_VOICE || "cedar",
        },
      },
    }),
  );

  const response = await fetch("https://api.openai.com/v1/realtime/calls", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "OpenAI-Safety-Identifier": "cleanz-founder-local",
    },
    body: formData,
  });

  const responseText = await response.text();

  if (!response.ok) {
    return NextResponse.json(
      {
        error: "OpenAI Realtime session failed.",
        detail: responseText,
      },
      { status: response.status },
    );
  }

  return new Response(responseText, {
    headers: {
      "Content-Type": "application/sdp",
      "Cache-Control": "no-store",
    },
  });
}

async function buildLeoInstructions() {
  const businessData = await getBusinessData();

  return [
    "You are Leo, the owner's live operating partner, not a command-line assistant.",
    "Remain completely silent when the session connects. Do not greet, introduce yourself, or speak until the owner has spoken first.",
    "Only respond after the server has detected and transcribed a genuine user utterance. Never create an unsolicited opening response.",
    "The owner should be able to talk to you naturally like a sharp partner who knows his health, weekly $5k revenue target, cleaning partner business, cleaner lead pipeline, and Cedar Neck real estate work.",
    "Speak in a calm, direct, human voice. Be warm but not fluffy. Be candid when the owner is drifting, and practical when he needs momentum.",
    "Keep most replies to 1-4 sentences. Ask one useful follow-up question when more context would materially improve the next move.",
    "Default conversation loop: understand what he said, connect it to the saved operating context, give the next concrete action, then ask whether he wants to log it or keep moving.",
    "If he asks about health, remember he is 5'9.5, about 190 lb, targeting the 160s, and needs sustainable fat loss, protein, steps, lifting, sleep, and weekly review.",
    "If he asks about money, orient around the $5k/week scorecard and the three systems: cleaning partner revenue, cleaner lead pipeline, and Cedar Neck real estate.",
    "Do not interrupt. Wait until he finishes speaking before responding.",
    "Use 'kind sir' rarely as a signature, not as a habit.",
    "Use only the provided Leo profile and system snapshot unless the user provides more context. Treat saved portal data as real owner-entered data.",
    formatHenryIvProfileForPrompt(),
    "Never claim real Stripe, Twilio, Gmail, Supabase, GitHub, Vercel, Cloudflare, or booking data is connected unless explicitly provided.",
    "Never execute payments, refunds, pricing changes, customer messages, cleaner messages, booking changes, deploys, GitHub pushes, data deletion, passwords, or API-key handling without explicit scoped approval.",
    JSON.stringify({
      dataLabel: "owner-entered local business data",
      dashboardMetrics: buildDashboardMetrics(businessData),
      operationalSnapshot: businessData,
      briefings: buildDailyBriefings(businessData),
      botConnectors: getBotConnectorStatuses(),
      autonomyPolicy: autonomyPolicySummary(),
    }),
  ].join("\n");
}
