import { getXaiOperatorResponse, isXaiBridgeConfigured } from "@/lib/ai/xai-bridge";
import { getGeminiOperatorResponse, isGeminiBridgeConfigured } from "@/lib/ai/gemini-bridge";
import { getOpenAiOperatorResponse, isOpenAiBridgeConfigured } from "@/lib/ai/openai-bridge";
import type { AgentRunResult } from "@/lib/agent/types";

type OperatorBridgeRequest = {
  command: string;
  agent: AgentRunResult;
};

export async function getOperatorResponse({ command, agent }: OperatorBridgeRequest) {
  const preference = (process.env.AI_TEXT_PROVIDER || "auto").toLowerCase();

  if ((preference === "auto" || preference === "gemini") && isGeminiBridgeConfigured()) {
    const gemini = await getGeminiOperatorResponse({ command, agent });

    if (gemini.connected || preference === "gemini") return gemini;
  }

  if ((preference === "auto" || preference === "openai") && isOpenAiBridgeConfigured()) {
    const openai = await getOpenAiOperatorResponse({ command, agent });

    if (openai.connected || preference === "openai") {
      return {
        provider: "openai" as const,
        ...openai,
      };
    }
  }

  if ((preference === "auto" || preference === "xai") && isXaiBridgeConfigured()) {
    const xai = await getXaiOperatorResponse({ command, agent });

    if (xai.connected || preference === "xai") return xai;
  }

  const openai = await getOpenAiOperatorResponse({ command, agent });

  return { provider: "openai" as const, ...openai };
}
