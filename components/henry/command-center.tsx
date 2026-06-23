"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight, Bot, BriefcaseBusiness, Check, ChevronRight, CircleDollarSign,
  Clock3, Cloud, Command, Download, Gauge, Headphones, ListTodo,
  MemoryStick, Menu, Mic, Pause, Play, Plus, Radio, RefreshCw, Search, Server, ShieldCheck,
  Sparkles, Square, Target, Users, X,
} from "lucide-react";
import { demoSnapshot } from "@/lib/platform/demo-data";
import { GoogleLeadSearch } from "@/components/henry/google-lead-search";
import type { AgentSummary, PlatformSnapshot, TaskSummary, WorkerSummary } from "@/lib/platform/types";

type View = "command" | "agents" | "leads" | "crm" | "revenue" | "operations" | "support" | "knowledge" | "system";

const navItems: Array<{ id: View; label: string; icon: typeof Command }> = [
  { id: "command", label: "Command", icon: Command },
  { id: "agents", label: "Agents", icon: Bot },
  { id: "leads", label: "Lead engine", icon: Target },
  { id: "crm", label: "CRM", icon: Users },
  { id: "revenue", label: "Revenue", icon: CircleDollarSign },
  { id: "operations", label: "Cleanz ops", icon: BriefcaseBusiness },
  { id: "support", label: "Support", icon: Headphones },
  { id: "knowledge", label: "Memory", icon: MemoryStick },
  { id: "system", label: "System", icon: ShieldCheck },
];

export function HenryCommandCenter() {
  const [view, setView] = useState<View>("command");
  const [snapshot, setSnapshot] = useState<PlatformSnapshot>(demoSnapshot);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function refresh() {
    try {
      const response = await fetch("/api/platform/snapshot", { cache: "no-store" });
      if (response.ok) setSnapshot((await response.json()) as PlatformSnapshot);
    } catch {
      setNotice("Snapshot refresh failed. The last safe demo snapshot remains visible.");
    }
  }

  return (
    <div className="henry-shell min-h-svh text-stone-100">
      <div className="henry-noise" />
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col border-r border-white/[0.07] bg-[#090b0a]/95 p-4 backdrop-blur-2xl transition-transform lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <Brand />
        <nav className="mt-8 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} onClick={() => { setView(item.id); setMenuOpen(false); }} className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${view === item.id ? "bg-lime-300 text-black shadow-[0_0_28px_rgba(190,242,100,0.14)]" : "text-stone-400 hover:bg-white/[0.05] hover:text-white"}`}>
                <Icon className="size-4" />
                <span className="flex-1 font-medium">{item.label}</span>
                {view === item.id && <ChevronRight className="size-3.5" />}
              </button>
            );
          })}
        </nav>
        <div className="mt-auto rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5">
          <div className="flex items-center gap-2 text-xs text-stone-300"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-300 opacity-50"/><span className="relative inline-flex size-2 rounded-full bg-lime-300"/></span>Control plane online</div>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-stone-600">Demo-safe · approval gated</p>
        </div>
      </aside>

      {menuOpen && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={() => setMenuOpen(false)} />}

      <main className="relative min-h-svh lg:pl-[268px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/[0.06] bg-[#080a09]/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button className="rounded-lg border border-white/10 p-2 text-stone-400 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu className="size-4" /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{navItems.find((item) => item.id === view)?.label}</p>
            <p className="hidden text-[11px] text-stone-500 sm:block">HENRY IV / Hermes Agent business operating system</p>
          </div>
          <div className="rounded-full border border-amber-300/20 bg-amber-300/[0.06] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-amber-200">{snapshot.mode} data</div>
          <button onClick={() => void refresh()} className="rounded-lg border border-white/10 p-2 text-stone-400 transition hover:text-white" aria-label="Refresh"><RefreshCw className="size-4" /></button>
          <div className="flex size-8 items-center justify-center rounded-full bg-stone-200 text-xs font-bold text-black">SJR</div>
        </header>

        {notice && <div className="mx-4 mt-4 flex items-center justify-between rounded-xl border border-amber-300/20 bg-amber-300/[0.06] px-4 py-3 text-xs text-amber-100 sm:mx-6 lg:mx-8"><span>{notice}</span><button onClick={() => setNotice(null)}><X className="size-4" /></button></div>}

        <div className="mx-auto max-w-[1700px] p-4 sm:p-6 lg:p-8">
          {view === "command" && <CommandView snapshot={snapshot} onSnapshotChange={setSnapshot} onNotice={setNotice} />}
          {view === "agents" && <AgentsView snapshot={snapshot} onSnapshotChange={setSnapshot} onNotice={setNotice} />}
          {view === "leads" && <LeadsView snapshot={snapshot} />}
          {view === "crm" && <CrmView snapshot={snapshot} />}
          {view === "revenue" && <RevenueView snapshot={snapshot} />}
          {view === "operations" && <OperationsView />}
          {view === "support" && <SupportView />}
          {view === "knowledge" && <KnowledgeView />}
          {view === "system" && <SystemView snapshot={snapshot} onSnapshotChange={setSnapshot} onNotice={setNotice} />}
        </div>
      </main>
    </div>
  );
}

function Brand() {
  return <div className="flex items-center gap-3"><div className="henry-mark flex size-10 items-center justify-center rounded-xl border border-lime-200/30 bg-lime-300 text-black"><span className="font-display text-lg font-black">H</span></div><div><p className="font-display text-lg font-bold tracking-[0.12em]">HENRY <span className="text-lime-300">IV</span></p><p className="font-mono text-[9px] uppercase tracking-[0.2em] text-stone-600">Jarvis interface · Hermes</p></div></div>;
}

function CommandView({ snapshot, onSnapshotChange, onNotice }: { snapshot: PlatformSnapshot; onSnapshotChange: (value: PlatformSnapshot) => void; onNotice: (value: string) => void }) {
  const [command, setCommand] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [listening, setListening] = useState(false);

  async function runTask() {
    if (command.trim().length < 3) return;
    setSubmitting(true);
    try {
      const response = await fetch("/api/platform/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: command, agent: "HENRY IV", priority: "normal" }) });
      const payload = await response.json() as { task?: TaskSummary; approvalRequired?: boolean; error?: string };
      if (!response.ok || !payload.task) throw new Error(payload.error ?? "Task submission failed.");
      onSnapshotChange({ ...snapshot, tasks: [payload.task, ...snapshot.tasks], activity: [{ id: crypto.randomUUID(), label: payload.approvalRequired ? "Approval requested" : "Task queued", detail: payload.task.title, time: "Now", tone: payload.approvalRequired ? "warning" : "info" }, ...snapshot.activity] });
      setCommand("");
      onNotice(payload.approvalRequired ? "Sensitive action detected. The task is waiting for explicit approval and has not executed." : "Task accepted by the HENRY IV queue.");
    } catch (error) { onNotice(error instanceof Error ? error.message : "Task submission failed safely."); }
    finally { setSubmitting(false); }
  }

  function startVoice() {
    const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SpeechRecognition) { onNotice("Browser speech recognition is unavailable. Realtime voice remains connector-ready."); return; }
    window.speechSynthesis?.cancel();
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US"; recognition.interimResults = false; recognition.continuous = false;
    setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => { setListening(false); onNotice("Voice capture ended without a command. No task was run."); };
    recognition.onresult = (event) => setCommand(event.results[0]?.[0]?.transcript ?? "");
    recognition.start();
  }

  return <div className="space-y-5">
    <section className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0c0f0d] p-5 shadow-2xl sm:p-7">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_20%,rgba(190,242,100,0.11),transparent_32%),linear-gradient(120deg,transparent,rgba(255,255,255,0.025),transparent)]" />
      <div className="relative grid gap-8 xl:grid-cols-[1fr_380px] xl:items-end">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-lime-300"><Radio className="size-3.5" />Primary objective</div>
          <h1 className="mt-4 max-w-4xl font-display text-3xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl">One operator. Every business system <span className="text-stone-500">under command.</span></h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-stone-400">{snapshot.objective}</p>
        </div>
        <div className="rounded-2xl border border-lime-200/15 bg-black/30 p-4">
          <div className="flex items-center justify-between"><span className="text-xs font-medium text-stone-300">Autonomy posture</span><span className="status-dot status-online">Guarded</span></div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full w-[74%] rounded-full bg-gradient-to-r from-lime-400 to-emerald-300" /></div>
          <p className="mt-3 text-[11px] leading-5 text-stone-500">Research and drafts may run. Sends, spend, deletion, production deploys, and financial actions require approval.</p>
        </div>
      </div>
    </section>

    <section className="rounded-2xl border border-white/[0.08] bg-[#0d100e] p-3 shadow-xl sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1"><div className="flex items-center gap-2 text-[11px] text-stone-400"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-300 opacity-40"/><span className="relative inline-flex size-2 rounded-full bg-lime-300"/></span><strong className="text-stone-200">Hermes voice is primary</strong><span className="text-stone-600">·</span><span>Ctrl+B in Hermes Desktop</span></div><span className="font-mono text-[9px] uppercase tracking-[0.14em] text-stone-600">Local mic below is fallback</span></div>
      <div className="flex items-end gap-2 rounded-xl border border-white/[0.08] bg-black/35 p-2 focus-within:border-lime-300/35">
        <button onClick={startVoice} className={`flex size-11 shrink-0 items-center justify-center rounded-lg transition ${listening ? "animate-pulse bg-red-400 text-black" : "bg-white/[0.06] text-stone-300 hover:bg-white/10"}`} aria-label="Browser fallback voice command"><Mic className="size-4" /></button>
        <textarea value={command} onChange={(event) => setCommand(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void runTask(); } }} rows={1} placeholder="Direct HENRY IV — find leads, prepare a report, draft a website…" className="min-h-11 flex-1 resize-none bg-transparent px-2 py-2.5 text-sm text-white outline-none placeholder:text-stone-600" />
        <button onClick={() => void runTask()} disabled={submitting || command.trim().length < 3} className="flex h-11 items-center gap-2 rounded-lg bg-lime-300 px-4 text-sm font-bold text-black transition hover:bg-lime-200 disabled:cursor-not-allowed disabled:opacity-35"><span className="hidden sm:inline">Run task</span>{submitting ? <RefreshCw className="size-4 animate-spin" /> : <ArrowUpRight className="size-4" />}</button>
      </div>
      <div className="mt-2 flex flex-wrap gap-2 px-1 font-mono text-[9px] uppercase tracking-[0.14em] text-stone-600"><span>⌘ K focus</span><span>•</span><span>Enter to run</span><span>•</span><span>Approval classifier active</span></div>
    </section>

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{snapshot.metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}</div>
    <div className="grid gap-5 2xl:grid-cols-[1.4fr_0.8fr]">
      <Panel title="Execution queue" eyebrow={`${snapshot.tasks.length} recent jobs`} action="View all">
        <div className="divide-y divide-white/[0.06]">{snapshot.tasks.slice(0, 6).map((task) => <TaskRow key={task.id} task={task} />)}</div>
      </Panel>
      <Panel title="Live activity" eyebrow="Agent event stream"><div className="space-y-1">{snapshot.activity.map((event) => <div key={event.id} className="flex gap-3 rounded-xl p-3 hover:bg-white/[0.025]"><span className={`mt-1 size-2 shrink-0 rounded-full ${event.tone === "success" ? "bg-lime-300" : event.tone === "warning" ? "bg-amber-300" : "bg-sky-300"}`} /><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-stone-200">{event.label}</p><p className="mt-1 truncate text-[11px] text-stone-500">{event.detail}</p></div><time className="font-mono text-[9px] text-stone-600">{event.time}</time></div>)}</div></Panel>
    </div>
  </div>;
}

function AgentsView({ snapshot, onSnapshotChange, onNotice }: { snapshot: PlatformSnapshot; onSnapshotChange: (value: PlatformSnapshot) => void; onNotice: (value: string) => void }) {
  async function act(agent: AgentSummary, body: { action: "run" } | { action: "toggle"; enabled: boolean }) {
    const response = await fetch(`/api/platform/agents/${agent.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const payload = await response.json() as { agent?: AgentSummary; error?: string };
    if (!response.ok || !payload.agent) { onNotice(payload.error ?? "Agent action failed safely."); return; }
    onSnapshotChange({ ...snapshot, agents: snapshot.agents.map((item) => item.id === payload.agent?.id ? payload.agent : item) });
    onNotice(`${payload.agent.name} updated in ${snapshot.mode} mode.`);
  }
  return <div className="space-y-5"><PageHeading eyebrow="Delegation layer" title="Agent control panel" detail="Each agent has a bounded role, explicit tool access, an operator kill switch, and an auditable manual-run path." />
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{snapshot.agents.map((agent) => <article key={agent.id} className={`rounded-2xl border p-4 transition ${agent.id === "henry" ? "border-lime-300/25 bg-lime-300/[0.04]" : "border-white/[0.07] bg-[#0d100e] hover:border-white/[0.13]"}`}><div className="flex items-start gap-3"><div className={`flex size-10 items-center justify-center rounded-xl ${agent.id === "henry" ? "bg-lime-300 text-black" : "bg-white/[0.05] text-stone-300"}`}><Bot className="size-5" /></div><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><h3 className="truncate text-sm font-bold">{agent.name}</h3><span className={`status-dot status-${agent.status}`}>{agent.status}</span></div><p className="mt-1 text-[11px] text-stone-500">{agent.role}</p></div></div><div className="mt-4 rounded-xl bg-black/25 p-3"><p className="font-mono text-[9px] uppercase tracking-[0.14em] text-stone-600">Current task</p><p className="mt-1.5 truncate text-xs text-stone-300">{agent.currentTask}</p></div><div className="mt-4 grid grid-cols-3 gap-2 text-center"><MiniStat label="Success" value={`${agent.successRate}%`} /><MiniStat label="Failures" value={String(agent.failures)} /><MiniStat label="Last run" value={agent.lastRun} /></div><div className="mt-4 flex flex-wrap gap-1.5">{agent.tools.map((tool) => <span key={tool} className="rounded-md border border-white/[0.07] px-2 py-1 text-[9px] text-stone-500">{tool}</span>)}</div><div className="mt-4 flex gap-2"><button disabled={!agent.enabled} onClick={() => void act(agent, { action: "run" })} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-white/[0.06] py-2 text-xs font-semibold hover:bg-white/10 disabled:opacity-30"><Play className="size-3" />Manual run</button><button disabled={agent.id === "henry"} onClick={() => void act(agent, { action: "toggle", enabled: !agent.enabled })} className={`relative h-9 w-12 rounded-lg border transition ${agent.enabled ? "border-lime-300/20 bg-lime-300/15" : "border-white/10 bg-black/30"}`} aria-label={`${agent.enabled ? "Disable" : "Enable"} ${agent.name}`}><span className={`absolute top-2 size-4 rounded bg-current transition ${agent.enabled ? "left-6 text-lime-300" : "left-1.5 text-stone-600"}`} /></button></div></article>)}</div></div>;
}

function LeadsView({ snapshot }: { snapshot: PlatformSnapshot }) {
  const [search, setSearch] = useState(""); const [status, setStatus] = useState("all"); const [industry, setIndustry] = useState("all");
  const industries = useMemo(() => Array.from(new Set(snapshot.leads.map((lead) => lead.industry))), [snapshot.leads]);
  const leads = snapshot.leads.filter((lead) => `${lead.businessName} ${lead.phone} ${lead.city}`.toLowerCase().includes(search.toLowerCase()) && (status === "all" || lead.websiteStatus === status) && (industry === "all" || lead.industry === industry));
  return <div className="space-y-5"><div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><PageHeading eyebrow="Public-data workflow" title="Lead engine" detail="State-by-state discovery with website classification and false-positive review controls." /><div className="flex gap-2"><a href="/api/platform/leads/export" className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-xs font-semibold text-stone-300 hover:bg-white/[0.05]"><Download className="size-4" />CSV</a><a href="#google-lead-search" className="flex items-center gap-2 rounded-xl bg-lime-300 px-3 py-2.5 text-xs font-bold text-black"><Plus className="size-4" />Run search</a></div></div><GoogleLeadSearch />
    <Panel title="Prospect registry" eyebrow={`${leads.length} matching businesses`}><div className="mb-4 grid gap-2 md:grid-cols-[1fr_180px_180px]"><label className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black/25 px-3"><Search className="size-4 text-stone-600" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, city, phone" className="w-full bg-transparent py-2.5 text-xs outline-none" /></label><Select value={industry} onChange={setIndustry} options={["all", ...industries]} /><Select value={status} onChange={setStatus} options={["all", "not_found", "needs_review", "found"]} /></div><div className="overflow-x-auto"><table className="w-full min-w-[920px] text-left"><thead><tr className="border-y border-white/[0.06] font-mono text-[9px] uppercase tracking-[0.13em] text-stone-600"><th className="px-3 py-3">Business</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">Market</th><th className="px-3 py-3">Industry</th><th className="px-3 py-3">Website</th><th className="px-3 py-3">Stage</th><th className="px-3 py-3">Confidence</th><th className="px-3 py-3">Done</th></tr></thead><tbody className="divide-y divide-white/[0.05]">{leads.map((lead) => <tr key={lead.id} className="text-xs hover:bg-white/[0.02]"><td className="px-3 py-4"><p className="font-semibold text-stone-200">{lead.businessName}</p><p className="mt-1 text-[10px] text-stone-600">{lead.source}</p></td><td className="px-3 py-4"><a href={`tel:${lead.phone}`} className="font-bold text-white hover:text-lime-300">{lead.phone}</a></td><td className="px-3 py-4 text-stone-400">{lead.city}, {lead.state}</td><td className="px-3 py-4 text-stone-400">{lead.industry}</td><td className="px-3 py-4"><WebsitePill status={lead.websiteStatus} /></td><td className="px-3 py-4 text-stone-400">{lead.stage}</td><td className="px-3 py-4"><span className="font-mono text-lime-200">{lead.confidence}%</span></td><td className="px-3 py-4"><span className={`flex size-6 items-center justify-center rounded-md border ${lead.completed ? "border-lime-300/30 bg-lime-300/10 text-lime-300" : "border-white/10 text-transparent"}`}><Check className="size-3.5" /></span></td></tr>)}</tbody></table></div></Panel>
    <div className="rounded-xl border border-amber-300/15 bg-amber-300/[0.04] p-4 text-[11px] leading-5 text-stone-400"><strong className="text-amber-200">Detection policy:</strong> Facebook, Yelp, Angi, Thumbtack, and generic directory profiles never count as an owned business website. Ambiguous results enter “Needs review.”</div></div>;
}

function CrmView({ snapshot }: { snapshot: PlatformSnapshot }) { return <GenericView eyebrow="Relationship system" title="CRM pipeline" detail="Leads, contacts, companies, follow-ups, and website opportunities in one operating queue"><div className="grid gap-3 md:grid-cols-4">{["New", "Qualified", "Proposal", "Won"].map((stage, index) => <Panel key={stage} title={stage} eyebrow={`${[18, 11, 6, 4][index]} records`}><div className="space-y-2">{snapshot.leads.filter((_, i) => i % 4 === index).map((lead) => <div key={lead.id} className="rounded-xl border border-white/[0.06] bg-black/20 p-3"><p className="text-xs font-semibold">{lead.businessName}</p><p className="mt-2 text-[10px] text-stone-500">{lead.industry} · {lead.city}</p><div className="mt-3 flex items-center justify-between"><span className="text-[10px] text-stone-600">Follow-up</span><Clock3 className="size-3 text-lime-300" /></div></div>)}</div></Panel>)}</div></GenericView>; }

function RevenueView({ snapshot }: { snapshot: PlatformSnapshot }) { return <GenericView eyebrow="Connector-ready analytics" title="Revenue intelligence" detail="Stripe, RevenueCat, downloads, refunds, conversion, ad spend, and ROAS with explicit demo labels."><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{snapshot.metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}</div><div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]"><Panel title="Revenue velocity" eyebrow="Last 30 days · demo"><div className="flex h-64 items-end gap-2 pt-8">{[26,34,31,44,39,58,52,68,61,74,66,82,78,91,86,96].map((height, i) => <div key={i} className="group flex-1 rounded-t bg-lime-300/15 transition hover:bg-lime-300/50" style={{ height: `${height}%` }} />)}</div></Panel><Panel title="Connector posture" eyebrow="No write actions"><div className="space-y-2">{snapshot.connectors.filter((connector) => ["Revenue", "Marketing"].includes(connector.category)).map((connector) => <ConnectorRow key={connector.name} {...connector} />)}</div></Panel></div></GenericView>; }

function OperationsView() { return <GenericView eyebrow="Cleanz / HCleanz" title="Daily operations" detail="Bookings, customer care, cleaner capacity, membership health, and revenue exceptions."><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{[{label:"Today's bookings",value:"24",detail:"19 confirmed · 5 pending"},{label:"Cleaner capacity",value:"82%",detail:"3 open shifts"},{label:"Memberships",value:"412",detail:"8 at-risk renewals"},{label:"Support exceptions",value:"7",detail:"2 escalated"}].map((item) => <MetricCard key={item.label} label={item.label} value={item.value} delta={item.detail} tone="neutral" />)}</div><div className="mt-5 grid gap-5 xl:grid-cols-2"><Panel title="Operational timeline" eyebrow="Today"><Timeline items={["08:30 · First cleaning teams dispatched","10:15 · Booking #4182 requested reschedule","11:05 · Stripe payment retry succeeded","12:30 · Afternoon briefing scheduled"]} /></Panel><Panel title="Capacity alerts" eyebrow="Operator attention"><Alert title="3 cleaner shifts unassigned" detail="Tomorrow, Queens and Brooklyn" tone="warning" /><Alert title="VIP churn signal" detail="8 memberships need review" tone="info" /><Alert title="Revenue reconciliation" detail="No unresolved demo exceptions" tone="success" /></Panel></div></GenericView>; }

function SupportView() { return <GenericView eyebrow="Approval-first communication" title="Customer support" detail="Knowledge-grounded drafts, customer history, ticket escalation, and operator approval before sending."><div className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]"><Panel title="Ticket queue" eyebrow="7 open"><div className="divide-y divide-white/[0.06]">{[["#4182","Reschedule request","High","Draft ready"],["#4179","Membership billing question","Normal","Researching"],["#4174","Cleaner arrival follow-up","Normal","Waiting customer"],["#4168","Refund request","Critical","Approval required"]].map((ticket) => <div key={ticket[0]} className="grid grid-cols-[70px_1fr_auto] items-center gap-3 py-4 text-xs"><span className="font-mono text-stone-600">{ticket[0]}</span><div><p className="font-semibold">{ticket[1]}</p><p className="mt-1 text-[10px] text-stone-600">{ticket[2]} priority</p></div><span className="rounded-md bg-white/[0.05] px-2 py-1 text-[10px] text-stone-400">{ticket[3]}</span></div>)}</div></Panel><Panel title="Support safeguards" eyebrow="Policy engine"><PolicyItem title="Draft only by default" detail="No message leaves the system automatically." /><PolicyItem title="Escalation rules" detail="Refunds, safety, and angry customers reach an operator." /><PolicyItem title="Tone memory" detail="Approved examples inform future drafts." /></Panel></div></GenericView>; }

function KnowledgeView() { return <GenericView eyebrow="Versioned operating memory" title="Knowledge & memory" detail="Business knowledge, policies, decisions, preferences, skills, and prior task outcomes remain searchable and attributable."><div className="grid gap-5 xl:grid-cols-[1fr_340px]"><Panel title="Knowledge index" eyebrow="Searchable namespaces"><div className="grid gap-3 sm:grid-cols-2">{[["Company policies","28 entries",ShieldCheck],["Business playbooks","16 entries",BriefcaseBusiness],["Historical decisions","42 entries",Clock3],["Agent skills","31 entries",Sparkles],["Support examples","87 entries",Headphones],["Task outcomes","1,204 entries",ListTodo]].map(([label,count,Icon]) => <div key={String(label)} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-black/20 p-3"><div className="flex size-9 items-center justify-center rounded-lg bg-white/[0.05]"><Icon className="size-4 text-lime-300" /></div><div><p className="text-xs font-semibold">{String(label)}</p><p className="mt-1 text-[10px] text-stone-600">{String(count)}</p></div></div>)}</div></Panel><Panel title="Update policy" eyebrow="Governance"><PolicyItem title="Version every change" detail="Never silently overwrite operating knowledge." /><PolicyItem title="Record provenance" detail="Store author, source, timestamp, and approval." /><PolicyItem title="Retrieval boundaries" detail="Agent access follows role and namespace." /></Panel></div></GenericView>; }

function SystemView({ snapshot, onSnapshotChange, onNotice }: { snapshot: PlatformSnapshot; onSnapshotChange: (value: PlatformSnapshot) => void; onNotice: (value: string) => void }) {
  async function workerAction(worker: WorkerSummary, action: "start" | "pause" | "stop") { const response = await fetch(`/api/platform/workers/${worker.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) }); const payload = await response.json() as { worker?: WorkerSummary; error?: string }; if (!response.ok || !payload.worker) { onNotice(payload.error ?? "Worker action failed safely."); return; } onSnapshotChange({ ...snapshot, workers: snapshot.workers.map((item) => item.id === payload.worker?.id ? payload.worker : item) }); onNotice(`${payload.worker.name} is now ${payload.worker.status}.`); }
  return <div className="space-y-5"><PageHeading eyebrow="Distributed execution" title="Workers & system health" detail="Heartbeat visibility, queue assignment, resource placeholders, logs, and operator controls for both machines." /><div className="grid gap-4 xl:grid-cols-2">{snapshot.workers.map((worker) => <article key={worker.id} className="rounded-2xl border border-white/[0.07] bg-[#0d100e] p-5"><div className="flex items-start justify-between gap-3"><div className="flex gap-3"><div className="flex size-11 items-center justify-center rounded-xl bg-white/[0.05]"><Server className="size-5 text-lime-300" /></div><div><h3 className="text-sm font-bold">{worker.name}</h3><p className="mt-1 text-[11px] text-stone-500">{worker.machine}</p></div></div><span className={`status-dot status-${worker.status}`}>{worker.status}</span></div><div className="mt-5 grid grid-cols-3 gap-2"><MiniStat label="Completed" value={String(worker.completed)} /><MiniStat label="Failed" value={String(worker.failed)} /><MiniStat label="Heartbeat" value={worker.lastHeartbeat} /></div><div className="mt-5 space-y-3"><Resource label="CPU" value={worker.cpu} /><Resource label="GPU" value={worker.gpu} /><Resource label="RAM" value={worker.ram} /></div><div className="mt-5 rounded-xl bg-black/25 p-3"><p className="font-mono text-[9px] uppercase tracking-wider text-stone-600">{worker.queue}</p><p className="mt-1 text-xs text-stone-300">{worker.currentTask}</p></div><div className="mt-4 grid grid-cols-3 gap-2"><WorkerButton icon={Play} label="Start" onClick={() => void workerAction(worker,"start")} /><WorkerButton icon={Pause} label="Pause" onClick={() => void workerAction(worker,"pause")} /><WorkerButton icon={Square} label="Stop" onClick={() => void workerAction(worker,"stop")} /></div></article>)}</div><div className="grid gap-5 xl:grid-cols-2"><Panel title="Connector health" eyebrow="Read-only until approved"><div className="space-y-2">{snapshot.connectors.map((connector) => <ConnectorRow key={connector.name} {...connector} />)}</div></Panel><Panel title="Safety controls" eyebrow="Production posture"><PolicyItem title="Audit everything" detail="Actor, resource, outcome, risk level, and metadata." /><PolicyItem title="Fail closed" detail="Production APIs reject requests without configured authentication." /><PolicyItem title="CAPTCHA checkpoint" detail="Browser tasks pause, save state, and request manual intervention." /><PolicyItem title="No ambient authority" detail="Each approval is scoped to one sensitive action." /></Panel></div></div>;
}

function PageHeading({ eyebrow, title, detail }: { eyebrow: string; title: string; detail: string }) { return <div><p className="font-mono text-[10px] uppercase tracking-[0.2em] text-lime-300">{eyebrow}</p><h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">{detail}</p></div>; }
function GenericView({ eyebrow, title, detail, children }: { eyebrow: string; title: string; detail: string; children: React.ReactNode }) { return <div className="space-y-5"><PageHeading eyebrow={eyebrow} title={title} detail={detail} />{children}</div>; }
function Panel({ title, eyebrow, action, children }: { title: string; eyebrow: string; action?: string; children: React.ReactNode }) { return <section className="rounded-2xl border border-white/[0.07] bg-[#0d100e] p-4 sm:p-5"><header className="mb-4 flex items-start justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-stone-600">{eyebrow}</p><h2 className="mt-1.5 text-sm font-bold text-stone-100">{title}</h2></div>{action && <button className="text-[10px] font-medium text-lime-300">{action}</button>}</header>{children}</section>; }
function MetricCard({ label, value, delta, tone }: PlatformSnapshot["metrics"][number]) { return <article className="rounded-2xl border border-white/[0.07] bg-[#0d100e] p-4"><div className="flex items-center justify-between"><p className="text-[11px] text-stone-500">{label}</p><Gauge className="size-3.5 text-stone-700" /></div><p className="mt-4 font-display text-2xl font-semibold tracking-tight text-white">{value}</p><p className={`mt-2 text-[10px] ${tone === "positive" ? "text-lime-300" : tone === "warning" ? "text-amber-300" : "text-stone-500"}`}>{delta}</p></article>; }
function TaskRow({ task }: { task: TaskSummary }) { return <div className="grid grid-cols-[1fr_auto] items-center gap-4 py-3.5 sm:grid-cols-[1fr_140px_110px]"><div className="min-w-0"><p className="truncate text-xs font-semibold text-stone-200">{task.title}</p><p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-stone-600">{task.id} · {task.agent}</p></div><span className={`status-dot status-${task.status}`}>{task.status.replace("_", " ")}</span><span className="hidden text-right text-[10px] capitalize text-stone-600 sm:block">{task.priority}</span></div>; }
function MiniStat({ label, value }: { label: string; value: string }) { return <div className="rounded-lg border border-white/[0.05] bg-black/20 px-2 py-2"><p className="font-mono text-[8px] uppercase tracking-wider text-stone-600">{label}</p><p className="mt-1 truncate text-[11px] font-semibold text-stone-300">{value}</p></div>; }
function WebsitePill({ status }: { status: "found" | "not_found" | "needs_review" }) { const labels = { found: "Website found", not_found: "No website", needs_review: "Needs review" }; return <span className={`status-dot ${status === "found" ? "status-online" : status === "not_found" ? "status-offline" : "status-waiting_approval"}`}>{labels[status]}</span>; }
function Select({ value, onChange, options }: { value: string; onChange: (value: string) => void; options: string[] }) { return <select value={value} onChange={(event) => onChange(event.target.value)} className="rounded-xl border border-white/[0.08] bg-[#090b0a] px-3 py-2.5 text-xs text-stone-300 outline-none">{options.map((option) => <option key={option} value={option}>{option.replaceAll("_", " ")}</option>)}</select>; }
function Resource({ label, value }: { label: string; value: number | null }) { return <div><div className="mb-1.5 flex justify-between font-mono text-[9px] uppercase tracking-wider text-stone-600"><span>{label}</span><span>{value === null ? "N/A" : `${value}%`}</span></div><div className="h-1 overflow-hidden rounded-full bg-white/[0.05]"><div className="h-full rounded-full bg-lime-300/70" style={{ width: `${value ?? 0}%` }} /></div></div>; }
function WorkerButton({ icon: Icon, label, onClick }: { icon: typeof Play; label: string; onClick: () => void }) { return <button onClick={onClick} className="flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.07] py-2 text-[10px] font-semibold text-stone-400 hover:bg-white/[0.05] hover:text-white"><Icon className="size-3" />{label}</button>; }
function ConnectorRow({ name, category, status, approvalRequired }: PlatformSnapshot["connectors"][number]) { return <div className="flex items-center gap-3 rounded-xl border border-white/[0.05] bg-black/20 p-3"><div className="flex size-8 items-center justify-center rounded-lg bg-white/[0.04]"><Cloud className="size-3.5 text-stone-500" /></div><div className="min-w-0 flex-1"><p className="text-xs font-semibold">{name}</p><p className="mt-1 text-[9px] text-stone-600">{category}{approvalRequired ? " · approval gated" : ""}</p></div><span className={`status-dot ${status === "ready" ? "status-online" : status === "demo" ? "status-waiting_approval" : "status-offline"}`}>{status}</span></div>; }
function Timeline({ items }: { items: string[] }) { return <div className="space-y-1">{items.map((item) => <div key={item} className="flex gap-3 py-3 text-xs text-stone-400"><span className="mt-1 size-2 rounded-full bg-lime-300/70" />{item}</div>)}</div>; }
function Alert({ title, detail, tone }: { title: string; detail: string; tone: "warning" | "info" | "success" }) { return <div className="mb-2 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-black/20 p-3"><span className={`size-2 rounded-full ${tone === "warning" ? "bg-amber-300" : tone === "success" ? "bg-lime-300" : "bg-sky-300"}`} /><div><p className="text-xs font-semibold">{title}</p><p className="mt-1 text-[10px] text-stone-600">{detail}</p></div></div>; }
function PolicyItem({ title, detail }: { title: string; detail: string }) { return <div className="mb-3 flex gap-3"><div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-lime-300/10 text-lime-300"><Check className="size-3" /></div><div><p className="text-xs font-semibold text-stone-200">{title}</p><p className="mt-1 text-[10px] leading-4 text-stone-600">{detail}</p></div></div>; }
