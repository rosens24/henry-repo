"use client";

import { useState } from "react";
import { ExternalLink, LoaderCircle, MapPin, Search, Sheet } from "lucide-react";
import type { LeadPipelineResult } from "@/lib/leads/types";

const INDUSTRIES = [
  "Cleaning companies", "House cleaners", "Contractors", "HVAC contractors",
  "Landscapers", "Plumbers", "Electricians", "Real estate businesses",
  "Restaurants", "Local service businesses",
];

export function GoogleLeadSearch() {
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [limit, setLimit] = useState(20);
  const [writeToSheet, setWriteToSheet] = useState(true);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<LeadPipelineResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setRunning(true); setError(null); setResult(null);
    try {
      const response = await fetch("/api/platform/leads/google-to-sheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ city, state, industry, limit, writeToSheet }),
      });
      const payload = await response.json() as LeadPipelineResult & { error?: string };
      if (!response.ok && payload.mode !== "configuration_required") throw new Error(payload.error ?? "Lead search failed safely.");
      setResult(payload);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Lead search failed safely.");
    } finally { setRunning(false); }
  }

  const canRun = city.trim().length >= 2 && state.trim().length >= 2 && industry.trim().length >= 2;
  return (
    <section id="google-lead-search" className="rounded-2xl border border-lime-300/15 bg-[linear-gradient(135deg,rgba(190,242,100,0.07),rgba(13,16,14,0.92)_48%)] p-4 sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-lime-300">Google API workflow</p>
          <h2 className="mt-1.5 text-sm font-bold text-white">Find businesses without confirmed websites</h2>
          <p className="mt-2 max-w-2xl text-[11px] leading-5 text-stone-500">Searches public Google Places data, excludes confirmed owned websites, deduplicates by Place ID, and appends candidates to your configured Sheet.</p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-black/20 px-3 py-2 font-mono text-[9px] uppercase tracking-wider text-stone-500"><MapPin className="size-3 text-lime-300" />US public business data</div>
      </div>

      <div className="mt-5 grid gap-2 md:grid-cols-2 xl:grid-cols-[1fr_150px_1fr_100px_auto]">
        <Field label="City"><input value={city} onChange={(event) => setCity(event.target.value)} placeholder="e.g. Tampa" className="lead-input" /></Field>
        <Field label="State"><input value={state} onChange={(event) => setState(event.target.value)} placeholder="FL" className="lead-input" /></Field>
        <Field label="Industry"><select value={industry} onChange={(event) => setIndustry(event.target.value)} className="lead-input">{INDUSTRIES.map((item) => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Limit"><select value={limit} onChange={(event) => setLimit(Number(event.target.value))} className="lead-input">{[5, 10, 20].map((item) => <option key={item}>{item}</option>)}</select></Field>
        <button onClick={() => void run()} disabled={!canRun || running} className="mt-[19px] flex h-[42px] items-center justify-center gap-2 rounded-xl bg-lime-300 px-4 text-xs font-bold text-black transition hover:bg-lime-200 disabled:cursor-not-allowed disabled:opacity-35">
          {running ? <LoaderCircle className="size-4 animate-spin" /> : <Search className="size-4" />}{running ? "Searching" : "Run search"}
        </button>
      </div>

      <label className="mt-3 flex w-fit cursor-pointer items-center gap-2 text-[11px] text-stone-400">
        <input type="checkbox" checked={writeToSheet} onChange={(event) => setWriteToSheet(event.target.checked)} className="accent-lime-300" />
        Append qualified candidates to the configured Google Sheet
      </label>

      {error && <div className="mt-4 rounded-xl border border-red-300/20 bg-red-300/[0.05] px-4 py-3 text-xs text-red-200">{error}</div>}
      {result && <div className={`mt-4 rounded-xl border px-4 py-3 ${result.mode === "live" ? "border-lime-300/20 bg-lime-300/[0.05]" : "border-amber-300/20 bg-amber-300/[0.05]"}`}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <ResultMetric label="Discovered" value={result.discovered} />
          <ResultMetric label="No confirmed site" value={result.eligibleForSheet} />
          <ResultMetric label="Appended" value={result.appended} />
          <ResultMetric label="Duplicates skipped" value={result.duplicatesSkipped} />
          {result.sheetUrl && <a href={result.sheetUrl} target="_blank" rel="noreferrer" className="ml-auto flex items-center gap-1.5 text-[11px] font-semibold text-lime-300 hover:text-lime-200"><Sheet className="size-3.5" />Open Sheet<ExternalLink className="size-3" /></a>}
        </div>
        <p className="mt-3 text-[11px] text-stone-400">{result.message}</p>
      </div>}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1.5 block font-mono text-[8px] uppercase tracking-[0.14em] text-stone-600">{label}</span>{children}</label>;
}

function ResultMetric({ label, value }: { label: string; value: number }) {
  return <div><p className="font-display text-xl font-semibold text-white">{value}</p><p className="font-mono text-[8px] uppercase tracking-wider text-stone-600">{label}</p></div>;
}
