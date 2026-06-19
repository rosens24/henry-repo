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

export function LeadEngineDashboard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [counters, setCounters] = useState<Counters>(emptyCounters);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [expandedLeadId, setExpandedLeadId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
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

  return (
    <main className="grid flex-1 gap-2 p-2 xl:grid-cols-[310px_minmax(720px,1fr)]">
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
              onClick={() => nextLead && setExpandedLeadId(nextLead.id)}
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
                      onAddNote={() => addNote(lead.id)}
                      onNoteChange={(note) => setNoteDrafts((current) => ({ ...current, [lead.id]: note }))}
                      onPatch={(patch) => patchLead(lead.id, patch)}
                      onToggle={() => setExpandedLeadId((current) => (current === lead.id ? null : lead.id))}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function LeadRow({ lead, expanded, noteDraft, onToggle, onPatch, onNoteChange, onAddNote }: { lead: Lead; expanded: boolean; noteDraft: string; onToggle: () => void; onPatch: (patch: Record<string, unknown>) => void; onNoteChange: (note: string) => void; onAddNote: () => void }) {
  return (
    <>
      <tr className="border-b border-yellow-300/10 align-top text-zinc-200">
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
        <td className="px-3 py-4">
          <div className="grid gap-1">
            <Flag checked={lead.called} label="Called" onChange={(called) => onPatch({ called, callStatus: called ? "contacted" : "not_called" })} />
            <Flag checked={lead.interested} label="Interested" onChange={(interested) => onPatch({ interested, callStatus: interested ? "interested" : lead.callStatus })} />
            <Flag checked={lead.followUp} label="Follow-up" onChange={(followUp) => onPatch({ followUp, callStatus: followUp ? "follow_up" : lead.callStatus })} />
            <Flag checked={lead.doNotCall} label="DNC" onChange={(doNotCall) => onPatch({ doNotCall, callStatus: doNotCall ? "do_not_call" : lead.callStatus })} />
          </div>
        </td>
        <td className="px-3 py-4">{lead.followUpAt ? new Date(lead.followUpAt).toLocaleDateString() : "None"}</td>
        <td className="px-3 py-4">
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
