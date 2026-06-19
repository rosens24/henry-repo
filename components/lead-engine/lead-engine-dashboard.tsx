"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Clipboard, Phone, ShieldAlert } from "lucide-react";

type Lead = {
  id: string;
  businessName: string;
  phone?: string;
  industryName?: string;
  city: string;
  state: string;
  websiteStatus: string;
  leadScore: number;
  callStatus: string;
  assignedToName?: string;
  lastVerifiedAt?: string;
  followUpAt?: string;
  followUp: boolean;
  called: boolean;
  interested: boolean;
  doNotCall: boolean;
};

type Counters = {
  total_leads: number;
  no_website: number;
  weak_website: number;
  called: number;
  interested: number;
  follow_ups_due: number;
  closed_won: number;
  do_not_call: number;
};

type Industry = {
  id: string;
  name: string;
};

const emptyCounters: Counters = {
  total_leads: 0,
  no_website: 0,
  weak_website: 0,
  called: 0,
  interested: 0,
  follow_ups_due: 0,
  closed_won: 0,
  do_not_call: 0,
};

const operators = ["Shalom", "Nate"] as const;

const scriptTabs = [
  {
    id: "opener",
    label: "Opener",
    text:
      "Hey, this is {operator} with Garten-Berg. I made a quick modern website preview for {business}. You do not have to buy anything. I just wanted to show it to you because your current web presence looks like it may be costing you calls.",
  },
  {
    id: "preview",
    label: "Free preview",
    text:
      "The preview is free to look at. If you like it and want to use it, we can launch it for you. If you do not like it, no pressure. I would rather show you the work first than ask you to imagine it.",
  },
  {
    id: "price",
    label: "Price",
    text:
      "The simple version is usually $750 to launch, then $49 per month for hosting, updates, and keeping it online. If you need payments, booking, or extra pages, I can quote that separately.",
  },
  {
    id: "close",
    label: "Close",
    text:
      "If I text or email the preview link, can you take a quick look today? If it feels useful, we can make changes with you and only move forward when you are comfortable using it.",
  },
];

export function LeadEngineDashboard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [counters, setCounters] = useState<Counters>(emptyCounters);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [expandedLeadId, setExpandedLeadId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [operator, setOperator] = useState<(typeof operators)[number]>("Shalom");
  const [activeScript, setActiveScript] = useState(scriptTabs[0].id);
  const [quote, setQuote] = useState({ setup: "750", monthly: "49" });
  const [filters, setFilters] = useState({
    state: "",
    city: "",
    zip: "",
    industryId: "",
    websiteStatus: "",
    callStatus: "",
    followUpDue: false,
  });

  useEffect(() => {
    void refresh();
    // Lead Engine refresh is intentionally user-triggered after initial load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refresh() {
    setStatus("loading");
    setError("");

    try {
      const [industryResponse, leadResponse] = await Promise.all([
        fetch("/api/lead-engine?action=industries"),
        fetch(`/api/lead-engine?${new URLSearchParams(activeFilterParams()).toString()}`),
      ]);

      if (!industryResponse.ok || !leadResponse.ok) {
        throw new Error("Lead Engine API is not ready. Check DATABASE_URL and auth configuration.");
      }

      const industryJson = (await industryResponse.json()) as { industries: Industry[] };
      const leadJson = (await leadResponse.json()) as { leads: Lead[]; counters: Counters };

      setIndustries(industryJson.industries);
      setLeads(leadJson.leads);
      setCounters(leadJson.counters);
      setSelectedLeadId((current) => current ?? leadJson.leads[0]?.id ?? null);
      setStatus("ready");
    } catch (caught) {
      setStatus("error");
      setError(caught instanceof Error ? caught.message : "Lead Engine failed to load.");
    }
  }

  function activeFilterParams() {
    return Object.fromEntries(
      Object.entries({
        ...filters,
        action: "leads",
      }).filter(([, value]) => value !== "" && value !== false),
    ) as Record<string, string>;
  }

  async function patchLead(id: string, patch: Record<string, unknown>) {
    const response = await fetch("/api/lead-engine", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });

    if (!response.ok) {
      setError("Lead update failed.");
      return;
    }

    await refresh();
  }

  async function addNote(leadId: string) {
    const note = noteDrafts[leadId]?.trim();
    if (!note) return;

    const response = await fetch("/api/lead-engine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "addNote", leadId, note }),
    });

    if (!response.ok) {
      setError("Note save failed.");
      return;
    }

    setNoteDrafts((current) => ({ ...current, [leadId]: "" }));
    await refresh();
  }

  const nextLead = useMemo(
    () => leads.find((lead) => !lead.called && !lead.doNotCall) ?? leads.find((lead) => !lead.doNotCall),
    [leads],
  );
  const selectedLead = useMemo(
    () => leads.find((lead) => lead.id === selectedLeadId) ?? leads[0],
    [leads, selectedLeadId],
  );
  const activeScriptText = useMemo(() => {
    const script = scriptTabs.find((item) => item.id === activeScript) ?? scriptTabs[0];
    return fillScript(script.text, selectedLead, operator, quote);
  }, [activeScript, operator, quote, selectedLead]);

  return (
    <main className="grid flex-1 gap-2 p-2 xl:grid-cols-[300px_minmax(680px,1fr)_360px]">
      <aside className="hud-panel sticky top-2 self-start rounded-md p-3">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="hud-title">Lead Engine</p>
            <h2 className="mt-1 text-2xl font-semibold text-white">Call filters</h2>
          </div>
          <button
            type="button"
            className="rounded-md border border-yellow-300/20 bg-yellow-300/10 px-3 py-2 text-xs font-semibold text-yellow-50"
            onClick={refresh}
          >
            Apply
          </button>
        </div>

        <div className="mb-3 grid grid-cols-2 gap-2">
          {operators.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setOperator(name)}
              className={`rounded-md px-3 py-2 text-sm font-semibold ${operator === name ? "bg-yellow-300 text-black" : "border border-yellow-300/20 bg-black/45 text-yellow-50"}`}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="grid gap-2">
          <FilterInput label="State" value={filters.state} onChange={(state) => setFilters((current) => ({ ...current, state: state.toUpperCase().slice(0, 2) }))} />
          <FilterInput label="City" value={filters.city} onChange={(city) => setFilters((current) => ({ ...current, city }))} />
          <FilterInput label="ZIP" value={filters.zip} onChange={(zip) => setFilters((current) => ({ ...current, zip }))} />
          <label className="grid gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
            Industry
            <select className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-sm text-white" value={filters.industryId} onChange={(event) => setFilters((current) => ({ ...current, industryId: event.target.value }))}>
              <option value="">All industries</option>
              {industries.map((industry) => <option key={industry.id} value={industry.id}>{industry.name}</option>)}
            </select>
          </label>
          <FilterSelect label="Website" value={filters.websiteStatus} values={["", "no_website", "broken_website", "outdated_website", "slow_website", "mobile_bad", "good_website", "unknown"]} onChange={(websiteStatus) => setFilters((current) => ({ ...current, websiteStatus }))} />
          <FilterSelect label="Call status" value={filters.callStatus} values={["", "new", "not_called", "called_no_answer", "voicemail_left", "contacted", "interested", "follow_up", "closed_won", "do_not_call"]} onChange={(callStatus) => setFilters((current) => ({ ...current, callStatus }))} />
          <label className="mt-1 flex items-center gap-2 rounded-md border border-yellow-300/15 bg-black/45 p-3 text-sm text-zinc-200">
            <input type="checkbox" checked={filters.followUpDue} onChange={(event) => setFilters((current) => ({ ...current, followUpDue: event.target.checked }))} />
            Today&apos;s follow-ups
          </label>
        </div>
      </aside>

      <section className="grid gap-2">
        <div className="grid grid-cols-4 gap-2 xl:grid-cols-8 max-[920px]:grid-cols-2">
          <Stat label="Total Leads" value={counters.total_leads} />
          <Stat label="No Website" value={counters.no_website} />
          <Stat label="Weak Website" value={counters.weak_website} />
          <Stat label="Called" value={counters.called} />
          <Stat label="Interested" value={counters.interested} />
          <Stat label="Follow-Ups" value={counters.follow_ups_due} />
          <Stat label="Closed/Won" value={counters.closed_won} />
          <Stat label="Do Not Call" value={counters.do_not_call} />
        </div>

        <div className="hud-panel rounded-md p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="hud-title">Today mode</p>
              <h2 className="mt-1 text-2xl font-semibold text-white">Highest-priority calling queue</h2>
            </div>
            <button
              type="button"
              disabled={!nextLead}
              onClick={() => {
                if (!nextLead) return;
                setSelectedLeadId(nextLead.id);
                setExpandedLeadId(nextLead.id);
              }}
              className="flex items-center gap-2 rounded-md border border-yellow-300/30 bg-yellow-300/15 px-4 py-2 text-sm font-semibold text-yellow-50 disabled:opacity-50"
            >
              Next Business
              <ArrowRight className="size-4" />
            </button>
          </div>
        </div>

        {status === "loading" ? (
          <StatePanel title="Loading Lead Engine" text="Fetching industries, counters, and filtered leads." />
        ) : status === "error" ? (
          <StatePanel title="Lead Engine unavailable" text={error} warning />
        ) : leads.length === 0 ? (
          <StatePanel title="No leads yet" text="Import a validated CSV, connect an approved API source, or manually create leads. No fake leads are hardcoded." />
        ) : (
          <div className="hud-panel overflow-hidden rounded-md">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1180px] border-collapse text-left text-sm">
                <thead className="border-b border-yellow-300/15 text-xs uppercase tracking-[0.14em] text-zinc-400">
                  <tr>
                    <th className="px-3 py-3">Business</th>
                    <th className="px-3 py-3">Phone</th>
                    <th className="px-3 py-3">Industry</th>
                    <th className="px-3 py-3">City</th>
                    <th className="px-3 py-3">Web</th>
                    <th className="px-3 py-3">Score</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Flags</th>
                    <th className="px-3 py-3">Follow-up</th>
                    <th className="px-3 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => (
                    <LeadRow
                      expanded={expandedLeadId === lead.id}
                      key={lead.id}
                      lead={lead}
                      noteDraft={noteDrafts[lead.id] ?? ""}
                      selected={selectedLead?.id === lead.id}
                      onAddNote={() => addNote(lead.id)}
                      onNoteChange={(note) => setNoteDrafts((current) => ({ ...current, [lead.id]: note }))}
                      onPatch={(patch) => patchLead(lead.id, patch)}
                      onSelect={() => setSelectedLeadId(lead.id)}
                      onToggle={() => {
                        setSelectedLeadId(lead.id);
                        setExpandedLeadId((current) => (current === lead.id ? null : lead.id));
                      }}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <aside className="hud-panel sticky top-2 self-start rounded-md p-3 xl:max-h-[calc(100svh-1rem)] xl:overflow-auto">
        <SalesPanel
          activeScript={activeScript}
          activeScriptText={activeScriptText}
          lead={selectedLead}
          noteDraft={selectedLead ? noteDrafts[selectedLead.id] ?? "" : ""}
          onAddNote={() => selectedLead && addNote(selectedLead.id)}
          onNoteChange={(note) => selectedLead && setNoteDrafts((current) => ({ ...current, [selectedLead.id]: note }))}
          onPatch={(patch) => selectedLead && patchLead(selectedLead.id, patch)}
          onScriptChange={setActiveScript}
          quote={quote}
          setQuote={setQuote}
        />
      </aside>
    </main>
  );
}

function SalesPanel({
  lead,
  activeScript,
  activeScriptText,
  noteDraft,
  quote,
  setQuote,
  onScriptChange,
  onPatch,
  onNoteChange,
  onAddNote,
}: {
  lead?: Lead;
  activeScript: string;
  activeScriptText: string;
  noteDraft: string;
  quote: { setup: string; monthly: string };
  setQuote: (quote: { setup: string; monthly: string }) => void;
  onScriptChange: (script: string) => void;
  onPatch: (patch: Record<string, unknown>) => void;
  onNoteChange: (note: string) => void;
  onAddNote: () => void;
}) {
  if (!lead) {
    return <StatePanel title="No lead selected" text="Pick a lead from the queue to load scripts, preview offer, quote, and call notes." />;
  }

  const previewSlug = lead.businessName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  return (
    <div className="grid gap-3">
      <div>
        <p className="hud-title">Sales cockpit</p>
        <h2 className="mt-1 text-2xl font-semibold text-white">{lead.businessName}</h2>
        <p className="mt-2 text-sm text-zinc-300">{lead.industryName || "Unknown"} · {lead.city}, {lead.state}</p>
      </div>

      {lead.doNotCall ? (
        <div className="rounded-md border border-red-300/30 bg-red-400/10 p-3 text-sm font-semibold text-red-100">
          Do Not Call is active. Do not call or export this lead without review.
        </div>
      ) : (
        <a className="flex items-center justify-center gap-2 rounded-md bg-yellow-300 px-3 py-3 text-2xl font-black text-black" href={`tel:${lead.phone}`}>
          <Phone className="size-5" />
          {lead.phone || "No phone"}
        </a>
      )}

      <div className="rounded-md border border-yellow-300/15 bg-black/35 p-3">
        <p className="hud-title">Free preview</p>
        <p className="mt-2 text-sm leading-6 text-zinc-300">Lead with the page already being made. They only pay if they want to use it.</p>
        <div className="mt-3 rounded-md bg-yellow-300/10 p-3 text-sm font-semibold text-yellow-50">
          gartenberg.app/preview/{previewSlug || "business"}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
          Setup
          <input className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-sm text-white" value={quote.setup} onChange={(event) => setQuote({ ...quote, setup: event.target.value })} />
        </label>
        <label className="grid gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
          Monthly
          <input className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-sm text-white" value={quote.monthly} onChange={(event) => setQuote({ ...quote, monthly: event.target.value })} />
        </label>
      </div>

      <div className="rounded-md border border-yellow-300/15 bg-black/35 p-3">
        <div className="flex flex-wrap gap-2">
          {scriptTabs.map((script) => (
            <button
              key={script.id}
              type="button"
              onClick={() => onScriptChange(script.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${activeScript === script.id ? "bg-yellow-300 text-black" : "bg-yellow-300/10 text-yellow-50"}`}
            >
              {script.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm leading-6 text-zinc-200">{activeScriptText}</p>
        <button className="mt-2 rounded-md border border-yellow-300/20 px-3 py-2 text-xs font-semibold text-yellow-50" type="button" onClick={() => navigator.clipboard?.writeText(activeScriptText)}>
          Copy script
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <QuickStatus label="Interested" onClick={() => onPatch({ interested: true, callStatus: "interested" })} />
        <QuickStatus label="Follow-up" onClick={() => onPatch({ followUp: true, callStatus: "follow_up" })} />
        <QuickStatus label="No answer" onClick={() => onPatch({ called: true, callStatus: "called_no_answer" })} />
        <QuickStatus label="Closed won" onClick={() => onPatch({ interested: true, callStatus: "closed_won" })} />
      </div>

      <textarea
        className="min-h-24 rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white"
        onChange={(event) => onNoteChange(event.target.value)}
        placeholder="Call notes, objection, preview feedback, next action."
        value={noteDraft}
      />
      <button className="rounded-md bg-yellow-300 px-4 py-2 font-bold text-black" type="button" onClick={onAddNote}>
        <Check className="mr-2 inline size-4" />
        Save note
      </button>
    </div>
  );
}

function QuickStatus({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="rounded-md border border-yellow-300/20 bg-yellow-300/10 px-3 py-2 text-xs font-semibold text-yellow-50" type="button" onClick={onClick}>
      {label}
    </button>
  );
}

function LeadRow({ lead, expanded, selected, noteDraft, onSelect, onToggle, onPatch, onNoteChange, onAddNote }: { lead: Lead; expanded: boolean; selected: boolean; noteDraft: string; onSelect: () => void; onToggle: () => void; onPatch: (patch: Record<string, unknown>) => void; onNoteChange: (note: string) => void; onAddNote: () => void }) {
  return (
    <>
      <tr className={`border-b border-yellow-300/10 align-top text-zinc-200 transition hover:bg-yellow-300/5 ${selected ? "bg-yellow-300/10" : ""}`} onClick={onSelect}>
        <td className="px-3 py-4 font-semibold text-white">{lead.businessName}</td>
        <td className="px-3 py-4">
          {lead.doNotCall ? <span className="inline-flex items-center gap-2 rounded-md bg-red-400/10 px-3 py-2 font-bold text-red-100"><ShieldAlert className="size-4" /> Do not call</span> : (
            <a className="inline-flex items-center gap-2 rounded-md bg-yellow-300 px-3 py-2 text-lg font-black text-black" href={`tel:${lead.phone}`}>
              <Phone className="size-4" />
              {lead.phone || "No phone"}
            </a>
          )}
        </td>
        <td className="px-3 py-4">{lead.industryName || "Unknown"}</td>
        <td className="px-3 py-4">{lead.city}, {lead.state}</td>
        <td className="px-3 py-4"><Badge>{lead.websiteStatus}</Badge></td>
        <td className="px-3 py-4 font-bold text-yellow-100">{lead.leadScore}</td>
        <td className="px-3 py-4"><Badge>{lead.callStatus}</Badge></td>
        <td className="px-3 py-4" onClick={(event) => event.stopPropagation()}>
          <div className="grid gap-1">
            <Flag checked={lead.called} label="Called" onChange={(called) => onPatch({ called, callStatus: called ? "contacted" : "not_called" })} />
            <Flag checked={lead.interested} label="Interested" onChange={(interested) => onPatch({ interested, callStatus: interested ? "interested" : lead.callStatus })} />
            <Flag checked={lead.followUp} label="Follow-up" onChange={(followUp) => onPatch({ followUp, callStatus: followUp ? "follow_up" : lead.callStatus })} />
            <Flag checked={lead.doNotCall} label="DNC" onChange={(doNotCall) => onPatch({ doNotCall, callStatus: doNotCall ? "do_not_call" : lead.callStatus })} />
          </div>
        </td>
        <td className="px-3 py-4">{lead.followUpAt ? new Date(lead.followUpAt).toLocaleDateString() : "None"}</td>
        <td className="px-3 py-4" onClick={(event) => event.stopPropagation()}>
          <div className="flex gap-2">
            <button className="rounded-md border border-yellow-300/20 px-3 py-2 text-xs font-semibold text-yellow-50" type="button" onClick={onToggle}>
              Notes
            </button>
            <button className="rounded-md border border-yellow-300/20 px-3 py-2 text-xs font-semibold text-yellow-50" type="button" onClick={() => navigator.clipboard?.writeText(lead.phone || "")}>
              <Clipboard className="size-3" />
            </button>
          </div>
        </td>
      </tr>
      {expanded ? (
        <tr className="border-b border-yellow-300/10 bg-black/35">
          <td className="px-3 py-4" colSpan={10}>
            <div className="grid gap-2 md:grid-cols-[1fr_auto]">
              <textarea
                className="min-h-24 rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white"
                onChange={(event) => onNoteChange(event.target.value)}
                placeholder="Add timestamped call notes, objections, next action, opt-out details, or proposal angle."
                value={noteDraft}
              />
              <button className="rounded-md bg-yellow-300 px-4 py-2 font-bold text-black" type="button" onClick={onAddNote}>
                <Check className="mr-2 inline size-4" />
                Save note
              </button>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}

function fillScript(text: string, lead: Lead | undefined, operator: string, quote: { setup: string; monthly: string }) {
  return text
    .replaceAll("{operator}", operator)
    .replaceAll("{business}", lead?.businessName ?? "your business")
    .replaceAll("$750", `$${quote.setup}`)
    .replaceAll("$49", `$${quote.monthly}`);
}

function FilterInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
      {label}
      <input className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-sm text-white" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function FilterSelect({ label, values, value, onChange }: { label: string; values: string[]; value: string; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
      {label}
      <select className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-sm text-white" value={value} onChange={(event) => onChange(event.target.value)}>
        {values.map((item) => <option key={item || "all"} value={item}>{item ? item.replaceAll("_", " ") : "All"}</option>)}
      </select>
    </label>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <article className="hud-panel rounded-md p-3">
      <p className="hud-title">{label}</p>
      <strong className="mt-2 block text-3xl text-white">{value}</strong>
    </article>
  );
}

function Badge({ children }: { children: string }) {
  return <span className="rounded-full border border-yellow-300/20 bg-yellow-300/10 px-2 py-1 text-xs font-semibold text-yellow-50">{children.replaceAll("_", " ")}</span>;
}

function Flag({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs text-zinc-300">
      <input checked={checked} type="checkbox" onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

function StatePanel({ title, text, warning = false }: { title: string; text: string; warning?: boolean }) {
  return (
    <section className={`hud-panel rounded-md p-8 ${warning ? "border-red-300/30" : ""}`}>
      <p className="hud-title">{title}</p>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-300">{text}</p>
    </section>
  );
}
