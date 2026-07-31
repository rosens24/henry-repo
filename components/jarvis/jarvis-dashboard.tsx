"use client";

import { useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { BriefcaseBusiness, Building2, CalendarCheck2, CheckCircle2, CreditCard, Database, Download, HeartPulse, LayoutDashboard, Mic2, PhoneCall, Plus, Radio, Save, Settings2, ShieldCheck, Target, Trash2, Upload } from "lucide-react";
import { ApprovalModal } from "@/components/jarvis/approval-modal";
import { AiProviderStatus } from "@/components/dashboard/ai-provider-status";
import { CommandInput } from "@/components/jarvis/command-input";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { JarvisOrb } from "@/components/jarvis/jarvis-orb";
import { SettingsPanel, type DashboardTheme } from "@/components/dashboard/settings-panel";
import { StartupAnimation } from "@/components/jarvis/startup-animation";
import { RealtimeVoiceControl } from "@/components/voice/realtime-voice-control";
import { LeadEngineDashboard } from "@/components/lead-engine/lead-engine-dashboard";
import { OperatingSystemDashboard } from "@/components/operating-system/operating-system-dashboard";
import { initialMessages } from "@/lib/mock-data/dashboard";
import { defaultBusinessData, getCedarNeckDealGoal, getCleanerLeadGoal, getCleanzCrmGoal, getWeeklyRevenueProgress, parseListInput, type BusinessData, type CedarNeckDealRecord, type CleanerLeadRecord, type CleanzCompanyRecord, type HealthCheckInRecord, type HealthOperatingSystem, type LearningMemoryRecord, type PersonalProfile, type WeeklyRevenuePlan, type WeeklyRevenueSystem } from "@/lib/business/business-data";
import type { ActionResult } from "@/lib/actions/action-types";
import type { AiStatus, JarvisMessage } from "@/lib/ai/types";

type DashboardViewId = "dashboard" | "lead-engine" | "builder-os" | "cleanz-crm" | "cleanz-leads" | "deals" | "goals" | "health" | "data" | "voice" | "paid";
const dashboardViewIds: DashboardViewId[] = ["dashboard", "lead-engine", "builder-os", "cleanz-crm", "cleanz-leads", "deals", "goals", "health", "data", "voice", "paid"];
const navItems: Array<{ id: DashboardViewId; label: string; shortLabel: string; icon: React.ReactNode; description: string }> = [
  { id: "dashboard", label: "Workspace", shortLabel: "Home", icon: <LayoutDashboard className="size-4" />, description: "Track cleaning partners, real estate, health, and personal operations." },
  { id: "cleanz-crm", label: "Cleaning Partners", shortLabel: "Clean", icon: <BriefcaseBusiness className="size-4" />, description: "Cleaning businesses, lead handoffs, status, and revenue share." },
  { id: "deals", label: "Real Estate", shortLabel: "Deals", icon: <Building2 className="size-4" />, description: "Cedar Neck real estate flow." },
  { id: "goals", label: "Weekly Goals", shortLabel: "Goals", icon: <Target className="size-4" />, description: "Run the weekly $5k operating scorecard." },
  { id: "health", label: "Health", shortLabel: "Health", icon: <HeartPulse className="size-4" />, description: "Daily personal operating rules." },
  { id: "data", label: "Data Input", shortLabel: "Data", icon: <Database className="size-4" />, description: "Owner-entered metrics and lists." },
  { id: "paid", label: "Paid Mode", shortLabel: "Paid", icon: <CreditCard className="size-4" />, description: "Live provider stack for real voice, automations, persistence, and outreach." },
  { id: "voice", label: "LEO Voice", shortLabel: "Voice", icon: <Mic2 className="size-4" />, description: "" },
];
const separateWorkspaceItems: Array<{ id: DashboardViewId; label: string; icon: React.ReactNode }> = [
  { id: "lead-engine", label: "Lead Gen", icon: <PhoneCall className="size-4" /> },
  { id: "builder-os", label: "Builder", icon: <LayoutDashboard className="size-4" /> },
];
const leoWaveformBars = Array.from({ length: 44 }, (_, index) => ({
  height: `${(12 + Math.abs(Math.sin(index * 0.54)) * 52).toFixed(2)}px`,
  animationDelay: `${index * 38}ms`,
}));
const leoParticleDots = Array.from({ length: 230 }, (_, index) => {
  const angle = index * 2.399963229728653;
  const radius = Math.sqrt((index + 0.35) / 230);
  const warp = 1 + Math.sin(index * 0.17) * 0.1;
  const x = 50 + Math.cos(angle) * radius * 35 * warp;
  const y = 50 + Math.sin(angle) * radius * 42 * (1 + Math.cos(index * 0.11) * 0.12);
  const size = 2 + ((index * 7) % 5);

  return {
    left: `${x.toFixed(2)}%`,
    top: `${y.toFixed(2)}%`,
    width: `${size}px`,
    height: `${size}px`,
    opacity: `${(0.42 + (index % 9) * 0.055).toFixed(2)}`,
    animationDelay: `${index * 22}ms`,
  };
});
const leoTendrilLines = Array.from({ length: 38 }, (_, index) => {
  const angle = (index * 360) / 38;
  const length = 18 + (index % 7) * 9;

  return {
    width: `${length}%`,
    transform: `rotate(${angle.toFixed(2)}deg) translateX(${(17 + (index % 5) * 2).toFixed(2)}%)`,
    animationDelay: `${index * 64}ms`,
    opacity: `${(0.18 + (index % 6) * 0.05).toFixed(2)}`,
  };
});

export function JarvisDashboard() {
  const [, setMessages] = useState<JarvisMessage[]>(initialMessages);
  const [status, setStatus] = useState<AiStatus>("idle");
  const [history, setHistory] = useState<string[]>([]);
  const [assistantName, setAssistantName] = useState("LEO");
  const [voiceMode, setVoiceMode] = useState(true);
  const [theme, setTheme] = useState<DashboardTheme>("neon");
  const [approvalAction, setApprovalAction] = useState<ActionResult | null>(null);
  const [businessData, setBusinessData] = useState<BusinessData>(defaultBusinessData);
  const [showStartup, setShowStartup] = useState(true);
  const [activeView, setActiveView] = useState<DashboardViewId>("dashboard");
  const [liveConversation, setLiveConversation] = useState<Array<{ role: "user" | "assistant"; content: string }>>([]);
  const commandInputRef = useRef<HTMLInputElement>(null);

  const isLoading = status === "thinking";

  useEffect(() => {
    async function refreshBusinessData() {
      try {
        const response = await fetch("/api/business-data");

        if (!response.ok) return;

        setBusinessData((await response.json()) as BusinessData);
      } catch {
        return;
      }
    }

    void refreshBusinessData();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const requestedView = new URLSearchParams(window.location.search).get("view");

      if (requestedView && dashboardViewIds.includes(requestedView as DashboardViewId)) {
        setActiveView(requestedView as DashboardViewId);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const startupTimer = window.setTimeout(() => setShowStartup(false), 2000);
    const welcomeTimer = window.setTimeout(() => {
      const welcome = "Welcome back. LEO is online. Your workspace is ready.";
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: welcome,
          createdAt: new Date().toISOString(),
          source: "system",
        },
      ]);
    }, 2100);

    return () => {
      window.clearTimeout(startupTimer);
      window.clearTimeout(welcomeTimer);
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        commandInputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  async function submitCommand(command: string, source: "typed" | "voice") {
    const trimmedCommand = command.trim();

    if (!trimmedCommand) {
      return;
    }

    const userMessage: JarvisMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmedCommand,
      createdAt: new Date().toISOString(),
      source,
    };

    setMessages((current) => [...current, userMessage]);
    setHistory((current) => [trimmedCommand, ...current.filter((item) => item !== trimmedCommand)].slice(0, 6));
    setStatus("thinking");

    try {
      const response = await fetch("/api/jarvis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: trimmedCommand, source, actorRole: "owner", readOnlyMode: true }),
      });

      if (!response.ok) {
        throw new Error("Leo API request failed.");
      }

      const result = (await response.json()) as {
        message: JarvisMessage;
        recommendedActions: ActionResult[];
        openAiBridge: { connected: boolean; content: string };
      };
      setStatus("speaking");
      setMessages((current) => [...current, result.message]);
      setApprovalAction(result.recommendedActions.find((action) => action.confirmationRequired) ?? null);
      speak(result.message.content);
      window.setTimeout(() => setStatus("idle"), 900);
    } catch {
      setStatus("idle");
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Command channel is online, but the local response failed. No external systems were contacted.",
          createdAt: new Date().toISOString(),
          source: "system",
        },
      ]);
    }
  }

  function approveAction(action: ActionResult) {
    setApprovalAction(null);
    setMessages((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        role: "assistant",
        content: `${action.actionName} approved for owner handoff. No GitHub push or live integration will run until you request a specific commit/push target.`,
        createdAt: new Date().toISOString(),
        source: "system",
      },
    ]);
  }

  return (
    <DashboardShell theme={theme}>
      <StartupAnimation show={showStartup} />
      <ApprovalModal action={approvalAction} onClose={() => setApprovalAction(null)} onApprove={approveAction} />
        <div className="henry-console-shell">
          <aside className="henry-side-rail">
          <nav className="grid gap-1.5">
            {navItems.map((item) => (
              <MenuButton
                key={item.id}
                active={activeView === item.id}
                icon={item.icon}
                label={item.shortLabel}
                onClick={() => setActiveView(item.id)}
              />
            ))}
          </nav>
          <div className="mt-6 border-t border-zinc-800 pt-4">
            <p className="px-3 text-[11px] font-medium text-zinc-600">Separate workspaces</p>
            <div className="mt-2 grid gap-1.5">
              {separateWorkspaceItems.map((item) => (
                <MenuButton
                  key={item.id}
                  active={activeView === item.id}
                  icon={item.icon}
                  label={item.label}
                  onClick={() => setActiveView(item.id)}
                />
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveView("voice")}
            title="Settings"
            aria-label="Settings"
            className="henry-settings-button mt-auto flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/55 px-3 py-3 text-sm font-medium text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-100"
          >
            <Settings2 className="size-4 text-zinc-500" />
            <span className="henry-settings-label">Settings</span>
          </button>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="henry-topbar">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-white">
                {activeView === "dashboard" ? "LEO Command" : [...navItems, ...separateWorkspaceItems.map((item) => ({ ...item, shortLabel: item.label, description: "Separate workspace." }))].find((item) => item.id === activeView)?.label}
              </h1>
              {(activeView === "dashboard" || navItems.find((item) => item.id === activeView)?.description) ? (
                <p className="mt-1 text-sm text-zinc-500">
                  {activeView === "dashboard" ? "Live operating partner for voice, health, revenue, partners, leads, and deals." : navItems.find((item) => item.id === activeView)?.description ?? "Separate workspace."}
                </p>
              ) : null}
            </div>
            <div className="hidden items-center gap-2 rounded-full border border-zinc-800 bg-black/35 px-3 py-2 text-xs text-zinc-400 sm:flex">
              <ShieldCheck className="size-4 text-emerald-300" />
              Local mode
            </div>
          </header>

          {activeView === "dashboard" ? (
            <LeoCommandView
              businessData={businessData}
              status={status}
              history={history}
              isLoading={isLoading}
              commandInputRef={commandInputRef}
              onSelectView={setActiveView}
              onSubmitCommand={submitCommand}
              liveConversation={liveConversation}
              onVoiceFeedEntry={(entry) => {
                if (entry.role === "system") return;
                const conversationEntry: { role: "user" | "assistant"; content: string } = {
                  role: entry.role,
                  content: entry.content,
                };
                setLiveConversation((current) => {
                  const lastEntry = current.at(-1);
                  if (lastEntry?.role === conversationEntry.role && lastEntry.content === conversationEntry.content) {
                    return current;
                  }
                  return [...current, conversationEntry].slice(-4);
                });
              }}
              onStatusChange={setStatus}
            />
          ) : activeView === "data" ? (
            <DataInputView key={businessData.updatedAt} businessData={businessData} onBusinessDataChange={setBusinessData} />
          ) : activeView === "cleanz-crm" ? (
            <CleanzCrmView key={`cleanz-${businessData.updatedAt}`} businessData={businessData} onBusinessDataChange={setBusinessData} />
          ) : activeView === "cleanz-leads" ? (
            <CleanzCleanerLeadsView key={`cleaner-leads-${businessData.updatedAt}`} businessData={businessData} onBusinessDataChange={setBusinessData} />
          ) : activeView === "lead-engine" ? (
            <LeadEngineDashboard />
          ) : activeView === "builder-os" ? (
            <BuilderOsView />
          ) : activeView === "deals" ? (
            <CedarNeckDealsView key={`deals-${businessData.updatedAt}`} businessData={businessData} onBusinessDataChange={setBusinessData} />
          ) : activeView === "goals" ? (
            <OperatingSystemDashboard />
          ) : activeView === "health" ? (
            <HealthOsView key={`health-${businessData.updatedAt}`} businessData={businessData} onBusinessDataChange={setBusinessData} />
          ) : activeView === "paid" ? (
            <PaidModeView />
          ) : (
            <VoiceSettingsView
              assistantName={assistantName}
              status={status}
              voiceMode={voiceMode}
              theme={theme}
              onAssistantNameChange={setAssistantName}
              onStatusChange={setStatus}
              onSubmitCommand={submitCommand}
              onThemeChange={setTheme}
              onVoiceModeChange={setVoiceMode}
            />
          )}
        </div>
      </div>
    </DashboardShell>
  );
}

function BuilderOsView() {
  const modules = [
    {
      name: "Lead Engine",
      state: "Live foundation",
      detail: "Find businesses, score weak websites, call, follow up, close, and hand off to Garten-Berg.",
    },
    {
      name: "Brand Engine",
      state: "Spec ready",
      detail: "Find UGC brand deals, draft pitches, track deliverables, invoices, contracts, renewals, and risk.",
    },
    {
      name: "AI Builder",
      state: "Next build",
      detail: "Generate websites, pages, funnels, app screens, and UGC pitch pages from structured briefs.",
    },
    {
      name: "Visual Editor",
      state: "Planned",
      detail: "Wix-like controls for sections, copy, media, CTAs, forms, colors, typography, spacing, and pages.",
    },
    {
      name: "Deployments",
      state: "Railway path",
      detail: "Review, deploy, host, monitor, and connect projects to domains, env vars, and analytics.",
    },
    {
      name: "Security Gate",
      state: "Required",
      detail: "Fail closed auth, no-store private APIs, vault-backed secrets, audit logs, and human approvals.",
    },
  ];

  const pipeline = ["Find", "Research", "Generate", "Edit", "Review", "Deploy", "Sell", "Optimize"];

  return (
    <main className="grid flex-1 gap-2 p-2 xl:grid-cols-[minmax(520px,1fr)_360px]">
      <HudSection title="Builder OS Command">
        <section className="rounded-md border border-yellow-300/15 bg-black/45 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-yellow-200">Garten-Berg + Leo</p>
          <h1 className="mt-3 max-w-4xl text-[clamp(2.4rem,6vw,5.6rem)] leading-[0.9] font-semibold text-white">
            The operating system for building and selling digital assets.
          </h1>
          <p className="mt-5 max-w-3xl text-sm leading-6 text-zinc-300">
            This combines lead generation, UGC brand deals, AI site and app generation, interactive editing,
            deployment, CRM, analytics, vault security, and human-approved automation into one workflow for Shalom and Nate.
          </p>
        </section>

        <div className="mt-2 grid grid-cols-4 gap-2 max-[900px]:grid-cols-2 max-[520px]:grid-cols-1">
          {pipeline.map((step, index) => (
            <article className="rounded-md border border-yellow-300/15 bg-black/45 p-3" key={step}>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">0{index + 1}</p>
              <h3 className="mt-2 text-xl font-semibold text-white">{step}</h3>
            </article>
          ))}
        </div>

        <div className="mt-2 grid gap-2 md:grid-cols-2">
          {modules.map((module) => (
            <article className="rounded-md border border-yellow-300/15 bg-black/45 p-3" key={module.name}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold text-white">{module.name}</h3>
                <span className="rounded-full border border-yellow-300/20 bg-yellow-300/10 px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-yellow-50">
                  {module.state}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-zinc-300">{module.detail}</p>
            </article>
          ))}
        </div>
      </HudSection>

      <HudSection title="Non-Negotiables">
        <div className="grid gap-2">
          {[
            "No private/prohibited scraping.",
            "No outbound automation without human approval.",
            "No browser-trusted role, user, or organization IDs in production.",
            "No lead, brand, contract, invoice, or token data in cacheable API responses.",
            "Every generated project gets security and deployment review before launch.",
            "Secrets live in vault/env only, never frontend code.",
          ].map((rule) => (
            <label className="flex items-start gap-3 rounded-md border border-yellow-300/15 bg-black/45 p-3 text-sm leading-5 text-zinc-300" key={rule}>
              <input className="mt-1 accent-yellow-300" type="checkbox" readOnly checked />
              {rule}
            </label>
          ))}
        </div>
      </HudSection>
    </main>
  );
}

type DashboardViewProps = {
  businessData: BusinessData;
  status: AiStatus;
  history: string[];
  isLoading: boolean;
  commandInputRef: React.RefObject<HTMLInputElement | null>;
  onSelectView: (view: DashboardViewId) => void;
  onSubmitCommand: (command: string, source: "typed" | "voice") => void;
  liveConversation?: Array<{ role: "user" | "assistant"; content: string }>;
  onVoiceFeedEntry?: (entry: { role: "user" | "assistant" | "system"; content: string }) => void;
  onStatusChange?: (status: AiStatus) => void;
};

function LeoCommandView({ status, history, isLoading, commandInputRef, onSubmitCommand, liveConversation = [], onVoiceFeedEntry, onStatusChange }: DashboardViewProps) {
  const waveformActive = status === "listening" || status === "thinking" || status === "speaking";
  const stateCopy = status === "listening" ? "Listening to you" : status === "thinking" ? "Connecting the dots" : status === "speaking" ? "LEO is responding" : "Ready when you are";

  return (
    <main className="henry-command-screen">
      <section className="henry-command-main henry-command-main-voice">
        <section className={`henry-core-stage henry-core-stage-alien is-${status}`} aria-label="LEO live voice organism">
          <div className="leo-void-field" aria-hidden="true" />
          <div className="leo-bio-shell" aria-hidden="true">
            <div className="leo-bio-ridge leo-bio-ridge-one" />
            <div className="leo-bio-ridge leo-bio-ridge-two" />
            <div className="leo-bio-ridge leo-bio-ridge-three" />
          </div>
          <div className="leo-tendril-field" aria-hidden="true">
            {leoTendrilLines.map((line, index) => (
              <span key={index} style={line} />
            ))}
          </div>
          <div className="henry-core-orbit henry-core-orbit-one" />
          <div className="henry-core-orbit henry-core-orbit-two" />
          <div className="henry-core-orbit henry-core-orbit-three" />
          <div className="henry-core">
            <div className="henry-core-ring" />
            <div className="henry-core-pulse" />
          </div>
          <div className="henry-core-state" aria-live="polite">
            <span>{status}</span>
            <strong>{stateCopy}</strong>
          </div>
          <div className={`leo-particle-cloud ${waveformActive ? "is-awake" : "is-resting"}`} aria-hidden="true">
            {leoParticleDots.map((dot, index) => (
              <span key={index} style={dot} />
            ))}
          </div>
          <div className={`henry-waveform ${waveformActive ? "is-active" : "is-idle"}`} aria-hidden="true">
            {leoWaveformBars.map((bar, index) => (
              <span key={index} style={{ height: waveformActive ? bar.height : "4px", animationDelay: bar.animationDelay }} />
            ))}
          </div>
          <div className="henry-live-memory" aria-live="polite">
            {liveConversation.slice(-2).map((entry, index) => (
              <article key={`${entry.role}-${entry.content}-${index}`} className={`is-${entry.role}`}>
                <span>{entry.role === "user" ? "Learning from you" : "LEO"}</span>
                <p>{entry.content}</p>
              </article>
            ))}
          </div>
        </section>
      </section>

      <section className="henry-voice-dock">
        <div className="henry-dock-status">
          <RealtimeVoiceControl variant="compact" onStatusChange={onStatusChange} onFeedEntry={onVoiceFeedEntry} />
        </div>
        <div className="henry-command-input-wrap">
          <CommandInput ref={commandInputRef} onSubmit={(command) => onSubmitCommand(command, "typed")} history={history} isLoading={isLoading} />
        </div>
      </section>
    </main>
  );
}

function TelemetryTile({ label, value, accent }: { label: string; value: string; accent: "cyan" | "amber" | "green" | "white" }) {
  return (
    <article className={`henry-telemetry-tile accent-${accent}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function DashboardView({ businessData, status, history, isLoading, commandInputRef, onSelectView, onSubmitCommand }: DashboardViewProps) {
  const cleanerGoal = getCleanerLeadGoal(businessData);
  const crmGoal = getCleanzCrmGoal(businessData);
  const dealGoal = getCedarNeckDealGoal(businessData);
  const priorities = [
    { label: "Send qualified cleaning leads to partners", level: "High", count: `${businessData.newLeads || businessData.cleanzCrm.length}` },
    { label: "Update cleaning business partner pipeline", level: "High", count: `${crmGoal.completed}/${crmGoal.currentGoal}` },
    { label: "Check real estate next actions", level: "Medium", count: `${dealGoal.completed}/${dealGoal.currentGoal}` },
    { label: "Review health and personal checklist", level: "Low", count: `${businessData.healthOs.dailyChecklist.length}` },
  ];
  const activity = [
    { title: "Cleaning partners tracked", detail: `${businessData.cleanzCrm.length} partner businesses loaded`, time: "Now" },
    { title: "Lead revenue model", detail: "Track 10-15% partner lead revenue instead of per-clean operations", time: "Live" },
    { title: "Real estate monitored", detail: `${dealGoal.completed} completed acquisition steps`, time: "Today" },
    { title: "Personal systems online", detail: `${businessData.healthOs.dailyChecklist.length} health checkpoints available`, time: "Updated" },
  ];
  const healthRows = [
    "Core services",
    "CRM sync",
    "Lead engine",
    "Voice engine",
    "Data store",
  ];

  return (
    <main className="grid w-full flex-1 content-start gap-4 p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] max-[900px]:w-[calc(100vw-20px)] max-[900px]:overflow-hidden max-[900px]:p-0 xl:grid-cols-[minmax(0,1fr)_354px]">
      <div className="grid min-w-0 gap-4">
        <section className="hud-panel rounded-xl p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-white">What should Leo track?</h2>
              <p className="mt-1 text-sm text-zinc-400">Update cleaning partners, real estate, health, or personal systems from one workspace.</p>
            </div>
            <button
              type="button"
              onClick={() => onSelectView("voice")}
              className="rounded-lg border border-zinc-700/70 bg-zinc-950/60 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-amber-300/35 hover:text-amber-100"
            >
              Voice console
            </button>
          </div>
          <div className="mt-5">
            <CommandInput ref={commandInputRef} onSubmit={(command) => onSubmitCommand(command, "typed")} history={history} isLoading={isLoading} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              { label: "Update cleaning partners", view: "cleanz-crm" as DashboardViewId },
              { label: "Open lead gen", view: "lead-engine" as DashboardViewId },
              { label: "Check real estate", view: "deals" as DashboardViewId },
              { label: "Review health", view: "health" as DashboardViewId },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onSelectView(item.view)}
                className="rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2 text-xs font-medium text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-100"
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="hud-panel rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Today&apos;s priorities</h3>
              <button type="button" onClick={() => onSelectView("data")} className="text-xs text-zinc-500 transition hover:text-zinc-200">View data</button>
            </div>
            <div className="mt-4 divide-y divide-zinc-800/80">
              {priorities.map((item, index) => (
                <button key={item.label} type="button" className="flex w-full items-center gap-3 py-3 text-left">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-zinc-800 text-xs font-semibold text-zinc-300">{index + 1}</span>
                  <span className="min-w-0 flex-1 text-sm text-zinc-200">{item.label}</span>
                  <span className={item.level === "High" ? "text-xs font-medium text-amber-300" : "text-xs font-medium text-zinc-500"}>{item.level}</span>
                  <span className="w-12 text-right text-xs text-zinc-500">{item.count}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="hud-panel rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Activity feed</h3>
              <span className="text-xs text-zinc-500">Live</span>
            </div>
            <div className="mt-4 divide-y divide-zinc-800/80">
              {activity.map((item) => (
                <article key={item.title} className="flex gap-3 py-3">
                  <span className="mt-1 size-2 rounded-full bg-emerald-400" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-zinc-100">{item.title}</p>
                    <p className="mt-1 text-xs text-zinc-500">{item.detail}</p>
                  </div>
                  <span className="text-xs text-zinc-600">{item.time}</span>
                </article>
              ))}
            </div>
          </section>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="hud-panel rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Cleaning revenue model</h3>
              <button type="button" onClick={() => onSelectView("cleanz-crm")} className="text-xs text-zinc-500 transition hover:text-zinc-200">This month</button>
            </div>
            <div className="mt-6 flex items-center gap-5">
              <strong className="text-3xl font-semibold tracking-tight text-white">10-15%</strong>
              <div className="grid flex-1 gap-2 text-xs text-zinc-500">
                <MetricLine label="Partner businesses" value={businessData.cleanzCrm.length} />
                <MetricLine label="Leads to place" value={businessData.newLeads} />
                <MetricLine label="Revenue entered" value={businessData.revenue} prefix="$" />
              </div>
            </div>
          </section>

          <section className="hud-panel rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Monthly targets</h3>
              <button type="button" onClick={() => onSelectView("health")} className="text-xs text-zinc-500 transition hover:text-zinc-200">Health</button>
            </div>
            <div className="mt-4 grid gap-3">
              <GoalStrip label="Cleaning Partners" completed={crmGoal.completed} total={crmGoal.currentGoal} />
              <GoalStrip label="Lead Gen Workspace" completed={cleanerGoal.completed} total={cleanerGoal.currentGoal} />
              <GoalStrip label="Real Estate" completed={dealGoal.completed} total={dealGoal.currentGoal} />
            </div>
          </section>
        </div>
      </div>

      <aside className="grid gap-4">
        <section className="hud-panel overflow-hidden rounded-xl">
          <div className="border-b border-zinc-800/80 px-5 py-4">
            <h3 className="text-base font-semibold text-white">Leo Voice</h3>
          </div>
          <div className="grid gap-4 p-5">
            <div className="flex items-center gap-4">
              <JarvisOrb status={status} />
              <div>
                <p className="text-sm font-semibold text-amber-300">{status === "idle" ? "Ready" : status}</p>
                <p className="mt-1 text-xs text-zinc-500">Use voice when you want Leo hands-free.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectView("voice")}
              className="rounded-lg border border-zinc-700/70 bg-zinc-950/55 px-4 py-3 text-left text-sm font-medium text-zinc-200 transition hover:border-amber-300/35 hover:text-amber-100"
            >
              Open voice controls
            </button>
          </div>
        </section>

        <section className="hud-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">System health</h3>
            <span className="text-xs text-zinc-500">Local</span>
          </div>
          <div className="mt-4 divide-y divide-zinc-800/80">
            {healthRows.map((row) => (
              <div key={row} className="flex items-center justify-between py-3 text-sm">
                <span className="flex items-center gap-2 text-zinc-300"><span className="size-2 rounded-full bg-emerald-400" />{row}</span>
                <span className="text-xs text-emerald-400">Operational</span>
              </div>
            ))}
          </div>
        </section>

        <section className="hud-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Operating stack</h3>
            <Radio className="size-4 text-zinc-500" />
          </div>
          <div className="mt-4 grid gap-2">
            {[
              { label: "Cleaning Partners", view: "cleanz-crm" as DashboardViewId },
              { label: "Real Estate", view: "deals" as DashboardViewId },
              { label: "Health", view: "health" as DashboardViewId },
              { label: "Data", view: "data" as DashboardViewId },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onSelectView(item.view)}
                className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/45 px-3 py-3 text-sm text-zinc-300 transition hover:border-zinc-600 hover:text-white"
              >
                {item.label}
                <span className="text-zinc-600">Open</span>
              </button>
            ))}
          </div>
        </section>
      </aside>
    </main>
  );
}

function MetricLine({ label, value, prefix = "" }: { label: string; value: number; prefix?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span>{label}</span>
      <span className="font-medium text-zinc-300">{prefix}{prefix ? value.toLocaleString() : value}</span>
    </div>
  );
}

function DataInputView({ businessData, onBusinessDataChange }: { businessData: BusinessData; onBusinessDataChange: (data: BusinessData) => void }) {
  const [draft, setDraft] = useState<BusinessData>(businessData);
  const [saveState, setSaveState] = useState("Ready");
  const [importState, setImportState] = useState("No import loaded");
  const [importFile, setImportFile] = useState<File | null>(null);
  const [googleSheetsUrl, setGoogleSheetsUrl] = useState("");
  const [importPreview, setImportPreview] = useState<Record<string, number> | null>(null);

  async function saveBusinessData() {
    setSaveState("Saving...");

    try {
      const response = await fetch("/api/business-data", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });

      if (!response.ok) {
        throw new Error("Business data save failed.");
      }

      const saved = (await response.json()) as BusinessData;
      onBusinessDataChange(saved);
      setSaveState("Saved");
    } catch {
      setSaveState("Save failed");
    }
  }

  async function runSpreadsheetImport(mode: "preview" | "import") {
    if (!importFile && !googleSheetsUrl.trim()) {
      setImportState("Choose an .xlsx file or paste a Google Sheets URL");
      return;
    }
    setImportState(mode === "preview" ? "Reading spreadsheet..." : "Importing confirmed rows...");

    try {
      const formData = new FormData();
      if (importFile) formData.append("file", importFile);
      if (!importFile && googleSheetsUrl.trim()) formData.append("googleSheetsUrl", googleSheetsUrl.trim());
      formData.append("mode", mode);
      const response = await fetch("/api/business-data/import", { method: "POST", body: formData });
      const result = (await response.json()) as { data?: BusinessData; summary?: Record<string, number>; totalRows?: number; source?: string; error?: string };

      if (!response.ok) {
        throw new Error(result.error || "Import failed.");
      }

      if (mode === "preview" && result.summary) {
        setImportPreview(result.summary);
        setImportState(`Preview ready: ${result.totalRows ?? 0} recognized rows from ${result.source === "google_sheets" ? "Google Sheets" : "Excel"}`);
        return;
      }

      if (result.data) {
        setDraft(result.data);
        onBusinessDataChange(result.data);
        setImportPreview(null);
        setImportFile(null);
        setGoogleSheetsUrl("");
        setImportState(`Imported ${result.totalRows ?? 0} rows`);
      }
    } catch (error) {
      setImportPreview(null);
      setImportState(error instanceof Error ? error.message : "Import failed");
    }
  }

  return (
    <main className="grid flex-1 gap-2 p-2 xl:grid-cols-[minmax(520px,1fr)_340px]">
      <HudSection title="Business Data Input">
        <div className="grid gap-2 md:grid-cols-2">
          <NumberField label="Revenue" value={draft.revenue} onChange={(revenue) => setDraft((current) => ({ ...current, revenue }))} />
          <NumberField label="New Bookings" value={draft.newBookings} onChange={(newBookings) => setDraft((current) => ({ ...current, newBookings }))} />
          <NumberField label="Missed Calls" value={draft.missedCalls} onChange={(missedCalls) => setDraft((current) => ({ ...current, missedCalls }))} />
          <NumberField label="Active Partners" value={draft.activeCleaners} onChange={(activeCleaners) => setDraft((current) => ({ ...current, activeCleaners }))} />
          <NumberField label="Upcoming Jobs" value={draft.upcomingJobs} onChange={(upcomingJobs) => setDraft((current) => ({ ...current, upcomingJobs }))} />
          <NumberField label="New Leads" value={draft.newLeads} onChange={(newLeads) => setDraft((current) => ({ ...current, newLeads }))} />
          <NumberField label="Open Customer Issues" value={draft.openCustomerIssues} onChange={(openCustomerIssues) => setDraft((current) => ({ ...current, openCustomerIssues }))} />
          <label className="grid gap-2 text-sm text-zinc-300">
            Partner Notes
            <input
              value={draft.cleanerAvailability}
              onChange={(event) => setDraft((current) => ({ ...current, cleanerAvailability: event.target.value }))}
              className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white outline-none focus:border-yellow-200/50"
            />
          </label>
        </div>
        <div className="mt-3 grid gap-2 lg:grid-cols-3">
          <ListField label="Completed Tasks" value={draft.completedTasks} onChange={(completedTasks) => setDraft((current) => ({ ...current, completedTasks }))} />
          <ListField label="Approval Needed" value={draft.approvalNeeded} onChange={(approvalNeeded) => setDraft((current) => ({ ...current, approvalNeeded }))} />
          <ListField label="Opportunities" value={draft.opportunities} onChange={(opportunities) => setDraft((current) => ({ ...current, opportunities }))} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={saveBusinessData}
            className="data-rail flex items-center gap-2 rounded-md border border-yellow-300/30 bg-yellow-300/15 px-4 py-2 text-sm font-semibold text-yellow-50"
          >
            <Save className="size-4" />
            Save Data
          </button>
          <label className="data-rail flex cursor-pointer items-center gap-2 rounded-md border border-zinc-300/25 bg-zinc-200/10 px-4 py-2 text-sm font-semibold text-zinc-50">
            <Upload className="size-4" />
            {importFile ? importFile.name : "Choose Excel"}
            <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" onChange={(event) => {
              setImportFile(event.target.files?.[0] ?? null);
              setGoogleSheetsUrl("");
              setImportPreview(null);
              setImportState(event.target.files?.[0]?.name || "No import loaded");
            }} />
          </label>
          <a
            href="/api/business-data/export"
            className="data-rail flex items-center gap-2 rounded-md border border-zinc-300/25 bg-zinc-200/10 px-4 py-2 text-sm font-semibold text-zinc-50"
          >
            <Download className="size-4" />
            Export Excel
          </a>
          <span className="text-xs uppercase tracking-[0.16em] text-zinc-400">{saveState}</span>
          <span className="text-xs uppercase tracking-[0.16em] text-zinc-500">{importState}</span>
        </div>
        <div className="mt-3 grid gap-2 rounded-lg border border-cyan-300/15 bg-black/35 p-3">
          <label className="grid gap-2 text-sm text-zinc-300">
            Google Sheets URL
            <input
              type="url"
              value={googleSheetsUrl}
              onChange={(event) => {
                setGoogleSheetsUrl(event.target.value);
                setImportFile(null);
                setImportPreview(null);
              }}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="rounded-md border border-cyan-300/20 bg-black/60 px-3 py-2 text-white outline-none placeholder:text-zinc-600 focus:border-cyan-200/50"
            />
          </label>
          <p className="text-xs text-zinc-500">For now, set General access to “Anyone with the link.” LEO reads the exact workbook URL only.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void runSpreadsheetImport("preview")} className="rounded-md border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm font-semibold text-cyan-50">
              Preview import
            </button>
            {importPreview ? (
              <button type="button" onClick={() => void runSpreadsheetImport("import")} className="rounded-md border border-emerald-300/30 bg-emerald-300/15 px-4 py-2 text-sm font-semibold text-emerald-50">
                Confirm import
              </button>
            ) : null}
          </div>
          {importPreview ? (
            <div className="grid gap-1 text-xs text-zinc-300 sm:grid-cols-2 lg:grid-cols-3" aria-label="Import preview">
              {Object.entries(importPreview).filter(([, count]) => count > 0).map(([section, count]) => (
                <span key={section} className="rounded-md border border-zinc-700/50 bg-black/45 px-2 py-1.5">{importSectionLabel(section)}: {count}</span>
              ))}
            </div>
          ) : null}
        </div>
      </HudSection>
      <HudSection title="Current Source">
        <div className="grid gap-2 text-sm text-zinc-300">
          <p>This dashboard now uses owner-entered local business data saved on this machine.</p>
          <p>Last updated: <span className="text-yellow-100">{businessData.updatedAt === defaultBusinessData.updatedAt ? "Not saved yet" : businessData.updatedAt}</span></p>
          <p>Import Excel workbooks or public Google Sheets with tabs named Summary, Profile, Weekly Goals, Cleaning Partners, Cleaner Leads, Real Estate, Health Checkins, or Memory. List tabs append rows; Summary and Profile update their matching fields.</p>
          <p>Connect Stripe, Supabase, Twilio, and Gmail later to automate these fields.</p>
        </div>
        <LearningMemoryPanel draft={draft} onDraftChange={setDraft} />
      </HudSection>
    </main>
  );
}

function importSectionLabel(section: string) {
  const labels: Record<string, string> = {
    summary: "Summary",
    profile: "Profile",
    cleanzCrm: "Cleaning partners",
    cleanzCleanerLeads: "Cleaner leads",
    cedarNeckDeals: "Real estate",
    healthCheckIns: "Health check-ins",
    learningMemory: "Memory",
    weeklyGoals: "Weekly goals",
  };

  return labels[section] || section;
}

function LearningMemoryPanel({ draft, onDraftChange }: { draft: BusinessData; onDraftChange: Dispatch<SetStateAction<BusinessData>> }) {
  function addMemory() {
    onDraftChange((current) => ({
      ...current,
      learningMemory: [
        {
          id: crypto.randomUUID(),
          question: "What should LEO ask me about next?",
          answer: "",
          category: "personal",
          createdAt: new Date().toISOString(),
        },
        ...current.learningMemory,
      ],
    }));
  }

  function updateMemory(id: string, patch: Partial<LearningMemoryRecord>) {
    onDraftChange((current) => ({
      ...current,
      learningMemory: current.learningMemory.map((memory) => memory.id === id ? { ...memory, ...patch } : memory),
    }));
  }

  function removeMemory(id: string) {
    onDraftChange((current) => ({ ...current, learningMemory: current.learningMemory.filter((memory) => memory.id !== id) }));
  }

  return (
    <div className="mt-4 border-t border-zinc-800 pt-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-white">Learning Memory</h3>
          <p className="mt-1 text-xs text-zinc-500">Answers LEO should reuse when planning your health, business, voice, and systems.</p>
        </div>
        <button type="button" onClick={addMemory} className="flex shrink-0 items-center gap-2 rounded-md border border-yellow-300/30 bg-yellow-300/15 px-3 py-2 text-xs font-semibold text-yellow-50">
          <Plus className="size-3" />
          Add
        </button>
      </div>
      <div className="mt-3 grid gap-2">
        {draft.learningMemory.length === 0 ? (
          <EmptyState text="Add answers LEO should remember, or import them from the Memory sheet." />
        ) : draft.learningMemory.slice(0, 6).map((memory) => (
          <article key={memory.id} className="rounded-md border border-yellow-300/15 bg-black/45 p-3">
            <SelectField label="Category" value={memory.category} options={["health", "business", "voice", "personal", "systems"]} onChange={(category) => updateMemory(memory.id, { category: category as LearningMemoryRecord["category"] })} />
            <div className="mt-2 grid gap-2">
              <TextAreaField label="Question" value={memory.question} onChange={(question) => updateMemory(memory.id, { question })} />
              <TextAreaField label="Answer" value={memory.answer} onChange={(answer) => updateMemory(memory.id, { answer })} />
            </div>
            <button type="button" onClick={() => removeMemory(memory.id)} className="mt-2 flex items-center gap-2 rounded-md border border-red-300/20 bg-red-400/10 px-3 py-2 text-xs font-semibold text-red-100">
              <Trash2 className="size-3" />
              Remove
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

const paidModeStack = [
  {
    name: "OpenAI Realtime voice",
    cost: "$1-$5/day normal use",
    status: "Pay to enable",
    unlocks: "Natural live voice, spoken planning sessions, hands-free check-ins, and better reasoning.",
    env: "OPENAI_API_KEY plus account billing/quota",
  },
  {
    name: "OpenAI/Gemini/xAI text brain",
    cost: "$0.10-$1/day",
    status: "Pay to enable",
    unlocks: "Daily planning, question asking, summaries, goal reviews, and smarter business recommendations.",
    env: "OPENAI_API_KEY, GEMINI_API_KEY, or XAI_API_KEY",
  },
  {
    name: "Supabase/Postgres",
    cost: "$0-$25/month",
    status: "Optional but recommended",
    unlocks: "Cloud persistence, login-ready data, memory that survives local machine moves, team access later.",
    env: "DATABASE_URL or SUPABASE_URL + service role key",
  },
  {
    name: "Twilio",
    cost: "Usage based",
    status: "Later",
    unlocks: "Outbound calls/texts, missed-call follow-up, lead notifications, and call workflow tracking.",
    env: "TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN",
  },
  {
    name: "Stripe",
    cost: "Processing fees",
    status: "Later",
    unlocks: "Live payment reads, revenue booked, invoices, cash collected, and weekly $5k progress automation.",
    env: "STRIPE_SECRET_KEY",
  },
  {
    name: "Gmail/Calendar",
    cost: "Usually included",
    status: "Later",
    unlocks: "Draft follow-ups, schedule reviews, weekly planning, and deal/customer reminders.",
    env: "GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GOOGLE_CALENDAR_ID",
  },
];

function PaidModeView() {
  const dailyLow = 1.1;
  const dailyHigh = 7;

  return (
    <main className="grid flex-1 gap-2 p-2 xl:grid-cols-[360px_minmax(640px,1fr)]">
      <HudSection title="Paid Real-Life Mode">
        <div className="rounded-md border border-yellow-300/20 bg-yellow-300/10 p-4">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-yellow-100">Recommended paid setup</p>
          <p className="mt-3 text-4xl font-semibold text-white">${dailyLow.toFixed(2)}-${dailyHigh.toFixed(0)}</p>
          <p className="mt-1 text-sm text-zinc-300">Estimated daily AI/provider usage once voice and automations are actually running.</p>
        </div>
        <div className="mt-3 grid gap-2 text-sm text-zinc-300">
          <p>Start paid mode with OpenAI billing/quota first. That fixes the voice/chat blocker already showing in system status.</p>
          <p>Keep the portal local until the workflow is useful, then add Supabase/Postgres for cloud persistence.</p>
          <p>Do not pay for Twilio, Stripe, Gmail, or Calendar until the weekly scorecard and daily check-ins are being used consistently.</p>
        </div>
      </HudSection>

      <HudSection title="Provider Stack">
        <div className="grid gap-2">
          {paidModeStack.map((item) => (
            <article key={item.name} className="rounded-md border border-yellow-300/15 bg-black/45 p-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white">{item.name}</h3>
                  <p className="mt-1 text-sm text-zinc-300">{item.unlocks}</p>
                </div>
                <span className="rounded-md border border-yellow-300/20 bg-yellow-300/10 px-2 py-1 text-xs font-semibold text-yellow-100">{item.status}</span>
              </div>
              <div className="mt-3 grid gap-2 md:grid-cols-[160px_1fr]">
                <div className="rounded-md border border-zinc-800 bg-zinc-950/55 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Cost</p>
                  <p className="mt-1 text-sm font-semibold text-zinc-100">{item.cost}</p>
                </div>
                <div className="rounded-md border border-zinc-800 bg-zinc-950/55 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Needs</p>
                  <p className="mt-1 text-sm text-zinc-300">{item.env}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </HudSection>
    </main>
  );
}

function CleanzCrmView({ businessData, onBusinessDataChange }: { businessData: BusinessData; onBusinessDataChange: (data: BusinessData) => void }) {
  const [draft, setDraft] = useState<BusinessData>(businessData);
  const [saveState, setSaveState] = useState("Ready");
  const goal = getCleanzCrmGoal(draft);

  async function save() {
    await saveDashboardData(draft, onBusinessDataChange, setSaveState);
  }

  function addCompany() {
    const now = new Date().toISOString();
    setDraft((current) => ({
      ...current,
      cleanzCrm: [
        {
          id: crypto.randomUUID(),
          companyName: "",
          contactName: "",
          phone: "",
          email: "",
          website: "",
          status: "to_call",
          notes: "",
          nextStep: "Call and qualify cleaning needs.",
          createdAt: now,
          updatedAt: now,
        },
        ...current.cleanzCrm,
      ],
    }));
  }

  function updateCompany(id: string, patch: Partial<CleanzCompanyRecord>) {
    setDraft((current) => ({
      ...current,
      cleanzCrm: current.cleanzCrm.map((company) => company.id === id ? { ...company, ...patch, updatedAt: new Date().toISOString() } : company),
    }));
  }

  function removeCompany(id: string) {
    setDraft((current) => ({ ...current, cleanzCrm: current.cleanzCrm.filter((company) => company.id !== id) }));
  }

  return (
    <main className="grid flex-1 gap-2 p-2 xl:grid-cols-[320px_minmax(560px,1fr)]">
      <HudSection title="Cleaning Partner Pipeline">
        <GoalCard title="Companies called this month" goal={goal} />
        <button type="button" onClick={addCompany} className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-yellow-300/30 bg-yellow-300/15 px-4 py-2 text-sm font-semibold text-yellow-50">
          <Plus className="size-4" />
          Add Company
        </button>
        <button type="button" onClick={save} className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-zinc-300/25 bg-zinc-200/10 px-4 py-2 text-sm font-semibold text-zinc-50">
          <Save className="size-4" />
          Save CRM
        </button>
        <p className="mt-2 text-xs uppercase tracking-[0.16em] text-zinc-400">{saveState}</p>
      </HudSection>
      <HudSection title="Call List">
        <div className="grid gap-2">
          {draft.cleanzCrm.length === 0 ? (
            <EmptyState text="Add the first cleaning business partner. Leo will track notes, status, lead handoffs, and next step." />
          ) : draft.cleanzCrm.map((company) => (
            <article key={company.id} className="rounded-md border border-yellow-300/15 bg-black/45 p-3">
              <div className="grid gap-2 md:grid-cols-2">
                <TextField label="Company" value={company.companyName} onChange={(companyName) => updateCompany(company.id, { companyName })} />
                <TextField label="Contact" value={company.contactName} onChange={(contactName) => updateCompany(company.id, { contactName })} />
                <TextField label="Phone" value={company.phone} onChange={(phone) => updateCompany(company.id, { phone })} />
                <TextField label="Email" value={company.email} onChange={(email) => updateCompany(company.id, { email })} />
                <TextField label="Website" value={company.website} onChange={(website) => updateCompany(company.id, { website })} />
                <SelectField label="Status" value={company.status} options={["to_call", "called", "follow_up", "proposal", "won", "lost"]} onChange={(status) => updateCompany(company.id, { status: status as CleanzCompanyRecord["status"] })} />
              </div>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                <TextAreaField label="Notes" value={company.notes} onChange={(notes) => updateCompany(company.id, { notes })} />
                <TextAreaField label="Next Step" value={company.nextStep} onChange={(nextStep) => updateCompany(company.id, { nextStep })} />
              </div>
              <button type="button" onClick={() => removeCompany(company.id)} className="mt-2 flex items-center gap-2 rounded-md border border-red-300/20 bg-red-400/10 px-3 py-2 text-xs font-semibold text-red-100">
                <Trash2 className="size-3" />
                Remove
              </button>
            </article>
          ))}
        </div>
      </HudSection>
    </main>
  );
}

const nyRecruitingZones = [
  "10001 Manhattan",
  "11201 Brooklyn",
  "11101 Queens",
  "10451 Bronx",
  "10301 Staten Island",
  "11001 Nassau",
  "11550 Hempstead",
  "11743 Huntington",
  "10550 Mount Vernon",
  "10701 Yonkers",
  "10940 Middletown",
  "12550 Newburgh",
];

function CleanzCleanerLeadsView({ businessData, onBusinessDataChange }: { businessData: BusinessData; onBusinessDataChange: (data: BusinessData) => void }) {
  const [draft, setDraft] = useState<BusinessData>(businessData);
  const [saveState, setSaveState] = useState("Ready");
  const goal = getCleanerLeadGoal(draft);
  const leads = draft.cleanzCleanerLeads;
  const activeCount = leads.filter((lead) => lead.status === "active").length;
  const screeningCount = leads.filter((lead) => ["screening", "interview"].includes(lead.status)).length;
  const contactQueueCount = leads.filter((lead) => !["active", "not_fit", "do_not_contact"].includes(lead.status)).length;

  async function save() {
    await saveDashboardData(draft, onBusinessDataChange, setSaveState);
  }

  function addLead() {
    const now = new Date().toISOString();
    setDraft((current) => ({
      ...current,
      cleanzCleanerLeads: [
        {
          id: crypto.randomUUID(),
          fullName: "",
          phone: "",
          email: "",
          zipCode: "",
          radiusMiles: 15,
          source: "manual",
          status: "new",
          consentNotes: "",
          notes: "",
          nextStep: "Confirm availability, service area, cleaning experience, and permission to contact.",
          createdAt: now,
          updatedAt: now,
        },
        ...current.cleanzCleanerLeads,
      ],
    }));
  }

  function updateLead(id: string, patch: Partial<CleanerLeadRecord>) {
    setDraft((current) => ({
      ...current,
      cleanzCleanerLeads: current.cleanzCleanerLeads.map((lead) => lead.id === id ? { ...lead, ...patch, updatedAt: new Date().toISOString() } : lead),
    }));
  }

  function removeLead(id: string) {
    setDraft((current) => ({ ...current, cleanzCleanerLeads: current.cleanzCleanerLeads.filter((lead) => lead.id !== id) }));
  }

  return (
    <main className="grid flex-1 gap-2 p-2 xl:grid-cols-[340px_minmax(640px,1fr)]">
      <HudSection title="Lead Gen Workspace">
        <GoalCard title="Lead sources tracked" goal={goal} />
        <div className="mt-3 grid grid-cols-3 gap-2">
          <MiniStat label="Active" value={activeCount} />
          <MiniStat label="Screening" value={screeningCount} />
          <MiniStat label="Queue" value={contactQueueCount} />
        </div>
        <div className="mt-3 rounded-md border border-yellow-300/15 bg-black/45 p-3">
          <p className="hud-title">NY sweep plan</p>
          <p className="mt-2 text-sm leading-6 text-zinc-300">
            Use 15-mile searches by ZIP, then add only candidates from approved, opt-in, referral, manual, or public business sources. Do not bulk-harvest private profile phone numbers.
          </p>
          <div className="mt-3 grid gap-1 text-xs text-zinc-300">
            {nyRecruitingZones.map((zone) => (
              <span key={zone} className="rounded-md border border-yellow-300/10 bg-yellow-300/5 px-2 py-1">{zone} · 15 mi</span>
            ))}
          </div>
        </div>
        <button type="button" onClick={addLead} className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-yellow-300/30 bg-yellow-300/15 px-4 py-2 text-sm font-semibold text-yellow-50">
          <Plus className="size-4" />
          Add Lead Source
        </button>
        <button type="button" onClick={save} className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-zinc-300/25 bg-zinc-200/10 px-4 py-2 text-sm font-semibold text-zinc-50">
          <Save className="size-4" />
          Save Lead Sources
        </button>
        <p className="mt-2 text-xs uppercase tracking-[0.16em] text-zinc-400">{saveState}</p>
      </HudSection>

      <HudSection title="Recruiting Board">
        <div className="grid gap-2">
          {leads.length === 0 ? (
            <EmptyState text="Add lead sources from consent-safe sources. Leo will track ZIP radius, contact status, notes, and next action." />
          ) : leads.map((lead) => (
            <article key={lead.id} className="rounded-md border border-yellow-300/15 bg-black/45 p-3">
              <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                <TextField label="Lead Source / Contact" value={lead.fullName} onChange={(fullName) => updateLead(lead.id, { fullName })} />
                <TextField label="Phone" value={lead.phone} onChange={(phone) => updateLead(lead.id, { phone })} />
                <TextField label="Email" value={lead.email} onChange={(email) => updateLead(lead.id, { email })} />
                <TextField label="ZIP Code" value={lead.zipCode} onChange={(zipCode) => updateLead(lead.id, { zipCode })} />
                <NumberField label="Radius Miles" value={lead.radiusMiles} onChange={(radiusMiles) => updateLead(lead.id, { radiusMiles })} />
                <SelectField label="Source" value={lead.source} options={["manual", "opt_in", "referral", "public_directory", "other"]} onChange={(source) => updateLead(lead.id, { source: source as CleanerLeadRecord["source"] })} />
                <SelectField label="Status" value={lead.status} options={["new", "to_contact", "contacted", "screening", "interview", "active", "not_fit", "do_not_contact"]} onChange={(status) => updateLead(lead.id, { status: status as CleanerLeadRecord["status"] })} />
              </div>
              <div className="mt-2 grid gap-2 md:grid-cols-3">
                <TextAreaField label="Consent / Source Notes" value={lead.consentNotes} onChange={(consentNotes) => updateLead(lead.id, { consentNotes })} />
                <TextAreaField label="Notes" value={lead.notes} onChange={(notes) => updateLead(lead.id, { notes })} />
                <TextAreaField label="Next Step" value={lead.nextStep} onChange={(nextStep) => updateLead(lead.id, { nextStep })} />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {lead.phone && lead.status !== "do_not_contact" ? (
                  <a href={`tel:${lead.phone}`} className="rounded-md bg-yellow-300 px-3 py-2 text-xs font-bold text-black">
                    Call Contact
                  </a>
                ) : null}
                <button type="button" onClick={() => removeLead(lead.id)} className="flex items-center gap-2 rounded-md border border-red-300/20 bg-red-400/10 px-3 py-2 text-xs font-semibold text-red-100">
                  <Trash2 className="size-3" />
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      </HudSection>
    </main>
  );
}

function CedarNeckDealsView({ businessData, onBusinessDataChange }: { businessData: BusinessData; onBusinessDataChange: (data: BusinessData) => void }) {
  const [draft, setDraft] = useState<BusinessData>(businessData);
  const [saveState, setSaveState] = useState("Ready");
  const goal = getCedarNeckDealGoal(draft);

  async function save() {
    await saveDashboardData(draft, onBusinessDataChange, setSaveState);
  }

  function addDeal() {
    const now = new Date().toISOString();
    setDraft((current) => ({
      ...current,
      cedarNeckDeals: [
        {
          id: crypto.randomUUID(),
          propertyName: "",
          address: "",
          dealType: "single_family",
          source: "",
          status: "new",
          askingPrice: 0,
          units: 1,
          notes: "",
          nextStep: "Research owner, property condition, rent upside, and motivation.",
          createdAt: now,
          updatedAt: now,
        },
        ...current.cedarNeckDeals,
      ],
    }));
  }

  function updateDeal(id: string, patch: Partial<CedarNeckDealRecord>) {
    setDraft((current) => ({
      ...current,
      cedarNeckDeals: current.cedarNeckDeals.map((deal) => deal.id === id ? { ...deal, ...patch, updatedAt: new Date().toISOString() } : deal),
    }));
  }

  function removeDeal(id: string) {
    setDraft((current) => ({ ...current, cedarNeckDeals: current.cedarNeckDeals.filter((deal) => deal.id !== id) }));
  }

  return (
    <main className="grid flex-1 gap-2 p-2 xl:grid-cols-[320px_minmax(560px,1fr)]">
      <HudSection title="Cedar Neck Deal Flow">
        <GoalCard title="Deals brought this month" goal={goal} />
        <button type="button" onClick={addDeal} className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-yellow-300/30 bg-yellow-300/15 px-4 py-2 text-sm font-semibold text-yellow-50">
          <Plus className="size-4" />
          Add Deal
        </button>
        <button type="button" onClick={save} className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-zinc-300/25 bg-zinc-200/10 px-4 py-2 text-sm font-semibold text-zinc-50">
          <Save className="size-4" />
          Save Deals
        </button>
        <p className="mt-2 text-xs uppercase tracking-[0.16em] text-zinc-400">{saveState}</p>
      </HudSection>
      <HudSection title="Deal Board">
        <div className="grid gap-2">
          {draft.cedarNeckDeals.length === 0 ? (
            <EmptyState text="Add a single-family or multifamily opportunity. Leo will keep the next action clear." />
          ) : draft.cedarNeckDeals.map((deal) => (
            <article key={deal.id} className="rounded-md border border-yellow-300/15 bg-black/45 p-3">
              <div className="grid gap-2 md:grid-cols-2">
                <TextField label="Property / Lead" value={deal.propertyName} onChange={(propertyName) => updateDeal(deal.id, { propertyName })} />
                <TextField label="Address" value={deal.address} onChange={(address) => updateDeal(deal.id, { address })} />
                <SelectField label="Type" value={deal.dealType} options={["single_family", "multifamily"]} onChange={(dealType) => updateDeal(deal.id, { dealType: dealType as CedarNeckDealRecord["dealType"] })} />
                <SelectField label="Status" value={deal.status} options={["new", "researching", "contacted", "underwriting", "offer_ready", "submitted", "dead"]} onChange={(status) => updateDeal(deal.id, { status: status as CedarNeckDealRecord["status"] })} />
                <TextField label="Source" value={deal.source} onChange={(source) => updateDeal(deal.id, { source })} />
                <NumberField label="Asking Price" value={deal.askingPrice} onChange={(askingPrice) => updateDeal(deal.id, { askingPrice })} />
                <NumberField label="Units" value={deal.units} onChange={(units) => updateDeal(deal.id, { units })} />
              </div>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                <TextAreaField label="Notes" value={deal.notes} onChange={(notes) => updateDeal(deal.id, { notes })} />
                <TextAreaField label="Next Step" value={deal.nextStep} onChange={(nextStep) => updateDeal(deal.id, { nextStep })} />
              </div>
              <button type="button" onClick={() => removeDeal(deal.id)} className="mt-2 flex items-center gap-2 rounded-md border border-red-300/20 bg-red-400/10 px-3 py-2 text-xs font-semibold text-red-100">
                <Trash2 className="size-3" />
                Remove
              </button>
            </article>
          ))}
        </div>
      </HudSection>
    </main>
  );
}

function WeeklyGoalsView({ businessData, onBusinessDataChange }: { businessData: BusinessData; onBusinessDataChange: (data: BusinessData) => void }) {
  const [draft, setDraft] = useState<BusinessData>(businessData);
  const [saveState, setSaveState] = useState("Ready");
  const progress = getWeeklyRevenueProgress(draft);

  async function save() {
    await saveDashboardData(draft, onBusinessDataChange, setSaveState);
  }

  function updatePlan(patch: Partial<WeeklyRevenuePlan>) {
    setDraft((current) => ({ ...current, weeklyRevenuePlan: { ...current.weeklyRevenuePlan, ...patch } }));
  }

  function updateSystem(id: WeeklyRevenueSystem["id"], patch: Partial<WeeklyRevenueSystem>) {
    setDraft((current) => ({
      ...current,
      weeklyRevenuePlan: {
        ...current.weeklyRevenuePlan,
        systems: current.weeklyRevenuePlan.systems.map((system) => system.id === id ? { ...system, ...patch } : system),
      },
    }));
  }

  return (
    <main className="grid flex-1 gap-2 p-2 xl:grid-cols-[340px_minmax(640px,1fr)]">
      <HudSection title="$5k Weekly Scorecard">
        <div className="rounded-md border border-yellow-300/20 bg-black/45 p-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Booked this week</p>
          <div className="mt-2 flex items-end justify-between">
            <p className="text-3xl font-semibold text-white">${progress.booked.toLocaleString()}</p>
            <p className="text-sm text-yellow-100">Target ${progress.target.toLocaleString()}</p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
            <div className="h-full rounded-full bg-yellow-300" style={{ width: `${progress.progressPercent}%` }} />
          </div>
          <p className="mt-2 text-xs text-zinc-400">${progress.remaining.toLocaleString()} left this week.</p>
        </div>
        <div className="mt-3 grid gap-2">
          <TextField label="Week Start" value={draft.weeklyRevenuePlan.weekStart} onChange={(weekStart) => updatePlan({ weekStart })} />
          <NumberField label="Weekly Revenue Target" value={draft.weeklyRevenuePlan.weeklyRevenueTarget} onChange={(weeklyRevenueTarget) => updatePlan({ weeklyRevenueTarget })} />
          <TextAreaField label="Weekly Review Notes" value={draft.weeklyRevenuePlan.reviewNotes} onChange={(reviewNotes) => updatePlan({ reviewNotes })} />
        </div>
        <button type="button" onClick={save} className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-yellow-300/30 bg-yellow-300/15 px-4 py-2 text-sm font-semibold text-yellow-50">
          <Save className="size-4" />
          Save Goals
        </button>
        <p className="mt-2 text-xs uppercase tracking-[0.16em] text-zinc-400">{saveState}</p>
      </HudSection>

      <HudSection title="Three Systems">
        <div className="grid gap-2">
          {draft.weeklyRevenuePlan.systems.map((system) => {
            const actionProgress = system.actionTarget > 0 ? Math.min(100, Math.round((system.completedActions / system.actionTarget) * 100)) : 0;
            return (
              <article key={system.id} className="rounded-md border border-yellow-300/15 bg-black/45 p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-white">{system.name}</h3>
                    <p className="mt-1 text-xs text-zinc-400">${system.revenueBooked.toLocaleString()} / ${system.weeklyRevenueTarget.toLocaleString()} booked</p>
                  </div>
                  <span className="rounded-md border border-yellow-300/20 px-2 py-1 text-xs text-yellow-100">{system.completedActions}/{system.actionTarget} actions</span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div className="h-full rounded-full bg-yellow-300" style={{ width: `${actionProgress}%` }} />
                </div>
                <div className="mt-3 grid gap-2 md:grid-cols-3">
                  <NumberField label="Revenue Booked" value={system.revenueBooked} onChange={(revenueBooked) => updateSystem(system.id, { revenueBooked })} />
                  <NumberField label="Actions Done" value={system.completedActions} onChange={(completedActions) => updateSystem(system.id, { completedActions })} />
                  <NumberField label="Action Target" value={system.actionTarget} onChange={(actionTarget) => updateSystem(system.id, { actionTarget })} />
                </div>
                <div className="mt-2 grid gap-2 md:grid-cols-2">
                  <NumberField label="System Revenue Target" value={system.weeklyRevenueTarget} onChange={(weeklyRevenueTarget) => updateSystem(system.id, { weeklyRevenueTarget })} />
                  <TextAreaField label="Next Money Action" value={system.nextAction} onChange={(nextAction) => updateSystem(system.id, { nextAction })} />
                </div>
              </article>
            );
          })}
        </div>
      </HudSection>
    </main>
  );
}

function HealthOsView({ businessData, onBusinessDataChange }: { businessData: BusinessData; onBusinessDataChange: (data: BusinessData) => void }) {
  const [draft, setDraft] = useState<BusinessData>(businessData);
  const [saveState, setSaveState] = useState("Ready");
  const health = draft.healthOs;
  const profile = draft.personalProfile;
  const latestCheckIn = draft.healthCheckIns[0];
  const poundsToTarget = Math.max(0, Math.round(((latestCheckIn?.weightLb || profile.currentWeightLb) - profile.targetWeightLb) * 10) / 10);

  async function save() {
    await saveDashboardData(draft, onBusinessDataChange, setSaveState);
  }

  function updateHealth(patch: Partial<HealthOperatingSystem>) {
    setDraft((current) => ({ ...current, healthOs: { ...current.healthOs, ...patch } }));
  }

  function updateProfile(patch: Partial<PersonalProfile>) {
    setDraft((current) => ({ ...current, personalProfile: { ...current.personalProfile, ...patch } }));
  }

  function addCheckIn() {
    const now = new Date().toISOString();
    setDraft((current) => ({
      ...current,
      healthCheckIns: [
        {
          id: crypto.randomUUID(),
          date: now.slice(0, 10),
          weightLb: current.personalProfile.currentWeightLb,
          calories: 0,
          proteinG: current.personalProfile.dailyProteinGoalG,
          steps: 0,
          workout: "",
          sleepHours: 0,
          notes: "",
          createdAt: now,
        },
        ...current.healthCheckIns,
      ],
    }));
  }

  function updateCheckIn(id: string, patch: Partial<HealthCheckInRecord>) {
    setDraft((current) => ({
      ...current,
      healthCheckIns: current.healthCheckIns.map((checkIn) => checkIn.id === id ? { ...checkIn, ...patch } : checkIn),
    }));
  }

  function removeCheckIn(id: string) {
    setDraft((current) => ({ ...current, healthCheckIns: current.healthCheckIns.filter((checkIn) => checkIn.id !== id) }));
  }

  return (
    <main className="grid flex-1 gap-2 p-2 xl:grid-cols-[340px_minmax(560px,1fr)]">
      <HudSection title="Health OS">
        <div className="grid grid-cols-2 gap-2">
          <MiniStat label="Current" value={profile.currentWeightLb} />
          <MiniStat label="To Target" value={poundsToTarget} />
        </div>
        <div className="grid gap-2 text-sm text-zinc-300">
          <p className="text-yellow-100">Simple operating rules for food, mind, body, and exercise. Leo can evolve this with you as your routine gets clearer.</p>
          <p>Keep it easy enough to run on busy days. The target is consistency, not a perfect-looking plan.</p>
        </div>
        <div className="mt-3 grid gap-2">
          <NumberField label="Height Inches" value={profile.heightInches} onChange={(heightInches) => updateProfile({ heightInches })} />
          <NumberField label="Current Weight" value={profile.currentWeightLb} onChange={(currentWeightLb) => updateProfile({ currentWeightLb })} />
          <NumberField label="Target Weight" value={profile.targetWeightLb} onChange={(targetWeightLb) => updateProfile({ targetWeightLb })} />
          <TextField label="Target Date" value={profile.targetDate} onChange={(targetDate) => updateProfile({ targetDate })} />
          <NumberField label="Protein Goal" value={profile.dailyProteinGoalG} onChange={(dailyProteinGoalG) => updateProfile({ dailyProteinGoalG })} />
          <NumberField label="Step Goal" value={profile.dailyStepGoal} onChange={(dailyStepGoal) => updateProfile({ dailyStepGoal })} />
          <TextAreaField label="Profile Notes" value={profile.notes} onChange={(notes) => updateProfile({ notes })} />
        </div>
        <button type="button" onClick={save} className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-yellow-300/30 bg-yellow-300/15 px-4 py-2 text-sm font-semibold text-yellow-50">
          <Save className="size-4" />
          Save Health OS
        </button>
        <button type="button" onClick={addCheckIn} className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-zinc-300/25 bg-zinc-200/10 px-4 py-2 text-sm font-semibold text-zinc-50">
          <Plus className="size-4" />
          Add Daily Check-in
        </button>
        <p className="mt-2 text-xs uppercase tracking-[0.16em] text-zinc-400">{saveState}</p>
      </HudSection>
      <HudSection title="Daily Process">
        <div className="grid gap-2 lg:grid-cols-2">
          <ListField label="Food" value={health.food} onChange={(food) => updateHealth({ food })} />
          <ListField label="Mind" value={health.mind} onChange={(mind) => updateHealth({ mind })} />
          <ListField label="Body" value={health.body} onChange={(body) => updateHealth({ body })} />
          <ListField label="Exercise" value={health.exercise} onChange={(exercise) => updateHealth({ exercise })} />
          <ListField label="Daily Checklist" value={health.dailyChecklist} onChange={(dailyChecklist) => updateHealth({ dailyChecklist })} />
          <TextAreaField label="Weekly Review" value={health.weeklyReview} onChange={(weeklyReview) => updateHealth({ weeklyReview })} />
        </div>
        <div className="mt-3 grid gap-2">
          <h3 className="text-base font-semibold text-white">Daily Check-ins</h3>
          {draft.healthCheckIns.length === 0 ? (
            <EmptyState text="Add a daily check-in to track weight, calories, protein, steps, sleep, workouts, and notes." />
          ) : draft.healthCheckIns.map((checkIn) => (
            <article key={checkIn.id} className="rounded-md border border-yellow-300/15 bg-black/45 p-3">
              <div className="grid gap-2 md:grid-cols-3">
                <TextField label="Date" value={checkIn.date} onChange={(date) => updateCheckIn(checkIn.id, { date })} />
                <NumberField label="Weight" value={checkIn.weightLb} onChange={(weightLb) => updateCheckIn(checkIn.id, { weightLb })} />
                <NumberField label="Calories" value={checkIn.calories} onChange={(calories) => updateCheckIn(checkIn.id, { calories })} />
                <NumberField label="Protein" value={checkIn.proteinG} onChange={(proteinG) => updateCheckIn(checkIn.id, { proteinG })} />
                <NumberField label="Steps" value={checkIn.steps} onChange={(steps) => updateCheckIn(checkIn.id, { steps })} />
                <NumberField label="Sleep Hours" value={checkIn.sleepHours} onChange={(sleepHours) => updateCheckIn(checkIn.id, { sleepHours })} />
              </div>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                <TextAreaField label="Workout" value={checkIn.workout} onChange={(workout) => updateCheckIn(checkIn.id, { workout })} />
                <TextAreaField label="Notes" value={checkIn.notes} onChange={(notes) => updateCheckIn(checkIn.id, { notes })} />
              </div>
              <button type="button" onClick={() => removeCheckIn(checkIn.id)} className="mt-2 flex items-center gap-2 rounded-md border border-red-300/20 bg-red-400/10 px-3 py-2 text-xs font-semibold text-red-100">
                <Trash2 className="size-3" />
                Remove
              </button>
            </article>
          ))}
        </div>
      </HudSection>
    </main>
  );
}

async function saveDashboardData(draft: BusinessData, onBusinessDataChange: (data: BusinessData) => void, setSaveState: (state: string) => void) {
  setSaveState("Saving...");

  try {
    const response = await fetch("/api/business-data", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });

    if (!response.ok) {
      throw new Error("Dashboard data save failed.");
    }

    const saved = (await response.json()) as BusinessData;
    onBusinessDataChange(saved);
    setSaveState("Saved");
  } catch {
    setSaveState("Save failed");
  }
}

function GoalCard({ title, goal }: { title: string; goal: ReturnType<typeof getCleanzCrmGoal> }) {
  return (
    <div className="rounded-md border border-yellow-300/20 bg-black/45 p-3">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">{title}</p>
      <div className="mt-2 flex items-end justify-between">
        <p className="text-3xl font-semibold text-white">{goal.completed}</p>
        <p className="text-sm text-yellow-100">Goal {goal.currentGoal}</p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
        <div className="h-full rounded-full bg-yellow-300" style={{ width: `${goal.progressPercent}%` }} />
      </div>
      <p className="mt-2 text-xs text-zinc-400">{goal.remaining} left. Next goal becomes {goal.nextGoalAfterHit} once this one is hit.</p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-md border border-dashed border-yellow-300/25 bg-black/35 p-4 text-sm text-zinc-300">{text}</div>;
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <article className="rounded-md border border-yellow-300/15 bg-black/45 p-2">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{label}</p>
      <strong className="mt-1 block text-xl text-white">{value}</strong>
    </article>
  );
}

function GoalStrip({ label, completed, total }: { label: string; completed: number; total: number }) {
  const progress = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;

  return (
    <div className="rounded-xl border border-zinc-700/55 bg-black/38 p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-zinc-300">{label}</span>
        <span className="text-xs font-semibold text-amber-100">{completed}/{total}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-900">
        <div className="h-full rounded-full bg-amber-300" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-2 text-sm text-zinc-300">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white outline-none focus:border-yellow-200/50"
      />
    </label>
  );
}

function TextAreaField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-2 text-sm text-zinc-300">
      {label}
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-28 resize-y rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white outline-none focus:border-yellow-200/50"
      />
    </label>
  );
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-2 text-sm text-zinc-300">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white outline-none focus:border-yellow-200/50"
      >
        {options.map((option) => (
          <option key={option} value={option}>{option.replaceAll("_", " ")}</option>
        ))}
      </select>
    </label>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="grid gap-2 text-sm text-zinc-300">
      {label}
      <input
        type="number"
        min="0"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white outline-none focus:border-yellow-200/50"
      />
    </label>
  );
}

function ListField({ label, value, onChange }: { label: string; value: string[]; onChange: (value: string[]) => void }) {
  return (
    <label className="grid gap-2 text-sm text-zinc-300">
      {label}
      <textarea
        value={value.join("\n")}
        onChange={(event) => onChange(parseListInput(event.target.value))}
        className="min-h-32 resize-y rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white outline-none focus:border-yellow-200/50"
      />
    </label>
  );
}

type VoiceSettingsViewProps = {
  assistantName: string;
  status: AiStatus;
  voiceMode: boolean;
  theme: DashboardTheme;
  onAssistantNameChange: (name: string) => void;
  onStatusChange: (status: AiStatus) => void;
  onSubmitCommand: (command: string, source: "typed" | "voice") => void;
  onThemeChange: (theme: DashboardTheme) => void;
  onVoiceModeChange: (enabled: boolean) => void;
};

function VoiceSettingsView({
  assistantName,
  status,
  voiceMode,
  theme,
  onAssistantNameChange,
  onStatusChange,
  onSubmitCommand,
  onThemeChange,
  onVoiceModeChange,
}: VoiceSettingsViewProps) {
  const [completedTasks, setCompletedTasks] = useState<string[]>([]);
  const briefingTasks = [
    { id: "am-1", period: "AM", text: "Send 10 qualified cleaning leads", value: "$400" },
    { id: "am-2", period: "AM", text: "Call 3 partner businesses", value: "$250" },
    { id: "am-3", period: "AM", text: "Confirm today's highest-value handoff", value: "$150" },
    { id: "pm-1", period: "PM", text: "Follow up on every warm reply", value: "$100" },
    { id: "pm-2", period: "PM", text: "Update partner pipeline and notes", value: "$50" },
    { id: "pm-3", period: "PM", text: "Review health checklist before wrap-up", value: "$50" },
  ];
  const completedValue = briefingTasks
    .filter((task) => completedTasks.includes(task.id))
    .reduce((sum, task) => sum + Number(task.value.replace(/[$,]/g, "")), 0);
  const completionPercent = Math.min(100, Math.round((completedValue / 1000) * 100));

  function toggleBriefingTask(id: string) {
    setCompletedTasks((current) => current.includes(id) ? current.filter((taskId) => taskId !== id) : [...current, id]);
  }

  function readBriefing() {
    onSubmitCommand("Leo read today's $1,000 plan and check what is still unfinished.", "voice");
  }

  return (
    <main className="grid flex-1 gap-5 p-4 max-[900px]:p-0 xl:grid-cols-[minmax(0,1fr)_370px]">
      <section className="hud-panel machine-core relative min-h-[720px] overflow-hidden rounded-[24px] p-5 max-[900px]:min-h-0 sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_34%,rgba(222,184,98,0.16),transparent_34%),linear-gradient(145deg,rgba(255,255,255,0.74),transparent_34%)]" />
        <div className="precision-shutter" />
        <div className="radar-slice" />
        <div className="scan-beam" />

        <div className="relative z-10 grid gap-6 xl:grid-cols-[minmax(340px,0.9fr)_minmax(360px,1fr)] xl:items-center">
          <div className="flex min-w-0 flex-col items-center">
            <JarvisOrb status={status} variant="console" />
            <div className="mt-3 grid w-full max-w-xl grid-cols-3 gap-2 text-center text-[10px] font-semibold uppercase tracking-[0.14em]">
              <span className="rounded-full border border-[#d7bd78]/50 bg-[#fffaf0]/80 px-2 py-2 text-[#866019]">{voiceMode ? "Voice on" : "Voice off"}</span>
              <span className="rounded-full border border-[#ded5c4] bg-white/70 px-2 py-2 capitalize text-[#5b554b]">{status === "idle" ? "Ready" : status}</span>
              <span className="rounded-full border border-[#ded5c4] bg-white/70 px-2 py-2 text-[#5b554b]">Local</span>
            </div>
          </div>

          <div className="rounded-[22px] border border-[#ded5c4] bg-white/74 p-5 shadow-[0_24px_70px_rgba(83,68,45,0.12)] backdrop-blur-xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9b7935]">Today</p>
                <h2 className="mt-1 text-3xl font-semibold tracking-tight text-[#211f1b]">$1,000 Plan</h2>
              </div>
              <button
                type="button"
                onClick={readBriefing}
                className="rounded-full border border-[#c9ad66] bg-[#2b2925] px-4 py-2 text-sm font-medium text-[#fff8e8] shadow-[0_10px_30px_rgba(64,48,22,0.18)]"
              >
                Brief me
              </button>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-sm text-[#6f685d]">
                <span>${completedValue.toLocaleString()} complete</span>
                <span>{completionPercent}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e9e0d1]">
                <div className="h-full rounded-full bg-[#b88a2a]" style={{ width: `${completionPercent}%` }} />
              </div>
            </div>

            <div className="mt-5 grid gap-3">
              {["AM", "PM"].map((period) => (
                <section key={period}>
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#9b7935]">
                    <CalendarCheck2 className="size-4" />
                    {period} Check-in
                  </div>
                  <div className="grid gap-2">
                    {briefingTasks.filter((task) => task.period === period).map((task) => {
                      const checked = completedTasks.includes(task.id);

                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => toggleBriefingTask(task.id)}
                          className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${checked ? "border-[#c9ad66] bg-[#fff7df]" : "border-[#e6ddcf] bg-white/70 hover:border-[#d1bb82]"}`}
                        >
                          <CheckCircle2 className={`size-5 shrink-0 ${checked ? "text-[#9b7935]" : "text-[#c7bdac]"}`} />
                          <span className="min-w-0 flex-1 text-sm font-medium text-[#2c2924]">{task.text}</span>
                          <span className="text-sm font-semibold text-[#9b7935]">{task.value}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-5 grid gap-4 xl:grid-cols-2">
          {voiceMode ? (
            <RealtimeVoiceControl onStatusChange={onStatusChange} />
          ) : (
            <div className="rounded-lg border border-zinc-700/50 bg-black/45 p-4 text-sm text-zinc-300">
              Voice mode is disabled in settings.
            </div>
          )}
        </div>
      </section>

      <aside className="grid content-start gap-4">
        <section className="hud-panel rounded-xl p-4">
          <p className="hud-title">Provider</p>
          <div className="mt-3">
            <AiProviderStatus />
          </div>
        </section>

        <section className="hud-panel rounded-xl p-4">
          <p className="hud-title">Control Settings</p>
          <div className="mt-3">
            <SettingsPanel
              assistantName={assistantName}
              voiceMode={voiceMode}
              theme={theme}
              onAssistantNameChange={onAssistantNameChange}
              onVoiceModeChange={onVoiceModeChange}
              onThemeChange={onThemeChange}
            />
          </div>
        </section>
      </aside>
    </main>
  );
}

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text.slice(0, 220));
  const voices = window.speechSynthesis.getVoices();
  const preferredVoice =
    voices.find((voice) => voice.name.toLowerCase().includes("daniel")) ||
    voices.find((voice) => voice.name.toLowerCase().includes("microsoft guy")) ||
    voices.find((voice) => voice.lang.startsWith("en"));

  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  utterance.rate = 0.92;
  utterance.pitch = 0.72;
  window.speechSynthesis.cancel();
  window.speechSynthesis.resume();
  window.speechSynthesis.speak(utterance);
}

function MenuButton({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`henry-menu-button flex min-w-0 items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition ${
        active
          ? "border-zinc-700 bg-zinc-900 text-white"
          : "border-transparent bg-transparent text-zinc-500 hover:border-zinc-800 hover:bg-zinc-950/70 hover:text-zinc-200"
      }`}
    >
      <span className={active ? "shrink-0 text-amber-300" : "shrink-0 text-zinc-600"}>{icon}</span>
      <span className="henry-menu-label min-w-0 truncate">{label}</span>
    </button>
  );
}

function HudSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="hud-panel rounded-md p-2.5">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="hud-title">{title}</h2>
        <Radio className="size-3 text-yellow-300" />
      </div>
      {children}
    </section>
  );
}
