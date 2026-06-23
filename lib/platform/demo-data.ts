import type { PlatformSnapshot } from "@/lib/platform/types";

const now = new Date().toISOString();

export const demoSnapshot: PlatformSnapshot = {
  mode: "demo",
  generatedAt: now,
  objective: "Build a qualified local-business pipeline and convert approved opportunities into website projects.",
  metrics: [
    { label: "Revenue / month", value: "$42.8K", delta: "+8.4%", tone: "positive" },
    { label: "Qualified leads", value: "128", delta: "+19 this week", tone: "positive" },
    { label: "Open pipeline", value: "$186K", delta: "34 opportunities", tone: "neutral" },
    { label: "Needs approval", value: "4", delta: "2 high priority", tone: "warning" },
  ],
  agents: [
    { id: "henry", name: "HENRY IV", role: "CEO / Hermes orchestration harness", status: "online", currentTask: "Monitoring operating plan", lastRun: "Now", successRate: 99.1, failures: 1, tools: ["Hermes Voice", "Planner", "Delegation", "Approvals"], enabled: true },
    { id: "lead-hunter", name: "Lead Hunter", role: "Public opportunity research", status: "working", currentTask: "Qualifying NY service companies", lastRun: "2m ago", successRate: 94.8, failures: 3, tools: ["Public web", "Website detection", "CSV"], enabled: true },
    { id: "website-builder", name: "Website Builder", role: "Garten-Berg delivery", status: "online", currentTask: "Waiting for approved lead", lastRun: "18m ago", successRate: 97.4, failures: 2, tools: ["Templates", "SEO", "Preview deploy"], enabled: true },
    { id: "crm", name: "CRM", role: "Pipeline operations", status: "online", currentTask: "Scheduling follow-ups", lastRun: "4m ago", successRate: 99.4, failures: 0, tools: ["Contacts", "Pipeline", "Reminders"], enabled: true },
    { id: "outreach", name: "Outreach", role: "Draft communications", status: "paused", currentTask: "Approval required", lastRun: "1h ago", successRate: 92.2, failures: 4, tools: ["Drafts", "Email", "Follow-up"], enabled: true },
    { id: "support", name: "Customer Support", role: "Ticket resolution", status: "working", currentTask: "Drafting 3 responses", lastRun: "1m ago", successRate: 96.7, failures: 2, tools: ["Knowledge base", "Tickets", "Escalation"], enabled: true },
    { id: "marketing", name: "Marketing / Ads", role: "Campaign intelligence", status: "online", currentTask: "Read-only performance scan", lastRun: "12m ago", successRate: 95.1, failures: 2, tools: ["Meta", "Google Ads", "ROAS"], enabled: true },
    { id: "research", name: "Research", role: "Market intelligence", status: "online", currentTask: "Competitor monitoring", lastRun: "8m ago", successRate: 98.2, failures: 1, tools: ["Public sources", "Reports"], enabled: true },
    { id: "finance", name: "Finance / Revenue", role: "Business metrics", status: "online", currentTask: "Reconciling demo metrics", lastRun: "5m ago", successRate: 99.8, failures: 0, tools: ["Stripe", "RevenueCat", "Forecasts"], enabled: true },
    { id: "security", name: "Security / Health", role: "System safeguards", status: "online", currentTask: "Watching audit stream", lastRun: "Now", successRate: 100, failures: 0, tools: ["Audit", "Health", "Policy"], enabled: true },
    { id: "briefing", name: "Daily Briefing", role: "Executive reporting", status: "online", currentTask: "Next report 12:30 PM", lastRun: "7:30 AM", successRate: 100, failures: 0, tools: ["Summaries", "Recommendations"], enabled: true },
    { id: "browser", name: "Browser Operator", role: "Approved browser tasks", status: "paused", currentTask: "No authorized session", lastRun: "Yesterday", successRate: 91.4, failures: 5, tools: ["Playwright", "Screenshots", "Checkpoints"], enabled: false },
  ],
  workers: [
    { id: "worker-a", name: "Worker Node A", machine: "Lenovo Legion · RTX 3070", status: "busy", queue: "lead-processing", currentTask: "Business website verification", completed: 284, failed: 6, lastHeartbeat: "12s ago", cpu: 42, gpu: 18, ram: 61 },
    { id: "worker-b", name: "Worker Node B", machine: "MacBook Air M3 · 16GB", status: "online", queue: "reports", currentTask: "Standing by", completed: 119, failed: 2, lastHeartbeat: "9s ago", cpu: 12, gpu: null, ram: 38 },
  ],
  tasks: [
    { id: "tsk_1042", title: "Verify websites for 30 Queens cleaners", agent: "Lead Hunter", status: "running", priority: "high", createdAt: now },
    { id: "tsk_1041", title: "Draft starter site for Harbor HVAC", agent: "Website Builder", status: "waiting_approval", priority: "high", createdAt: now },
    { id: "tsk_1040", title: "Reconcile yesterday's Cleanz revenue", agent: "Finance / Revenue", status: "completed", priority: "normal", createdAt: now },
    { id: "tsk_1039", title: "Prepare support reply for booking #4182", agent: "Customer Support", status: "waiting_approval", priority: "normal", createdAt: now },
    { id: "tsk_1038", title: "Generate afternoon operator briefing", agent: "Daily Briefing", status: "queued", priority: "normal", createdAt: now },
  ],
  leads: [
    { id: "lead_1", businessName: "Apex Home Cleaning", phone: "(718) 555-0144", city: "Queens", state: "NY", industry: "House Cleaning", websiteStatus: "not_found", stage: "Qualified", confidence: 96, source: "Public business registry", completed: false },
    { id: "lead_2", businessName: "Harbor HVAC Services", phone: "(516) 555-0187", city: "Hempstead", state: "NY", industry: "Contractor", websiteStatus: "needs_review", stage: "Contacted", confidence: 82, source: "Public search", completed: false },
    { id: "lead_3", businessName: "North Shore Property Care", phone: "(631) 555-0121", city: "Huntington", state: "NY", industry: "Service Company", websiteStatus: "found", websiteUrl: "https://example.com", stage: "New", confidence: 91, source: "Public search", completed: false },
    { id: "lead_4", businessName: "Brooklyn Stone & Tile", phone: "(347) 555-0193", city: "Brooklyn", state: "NY", industry: "Contractor", websiteStatus: "not_found", stage: "Proposal", confidence: 94, source: "Public business registry", completed: true },
  ],
  activity: [
    { id: "a1", label: "Lead batch started", detail: "Worker Node A accepted 30 records", time: "2m", tone: "info" },
    { id: "a2", label: "Approval requested", detail: "Website preview for Harbor HVAC", time: "7m", tone: "warning" },
    { id: "a3", label: "Revenue sync complete", detail: "Demo connector snapshot saved", time: "14m", tone: "success" },
    { id: "a4", label: "CAPTCHA checkpoint", detail: "Browser task paused; no bypass attempted", time: "1h", tone: "warning" },
  ],
  connectors: [
    { name: "Hermes Agent", category: "Agent runtime", status: "ready", approvalRequired: true },
    { name: "Stripe", category: "Revenue", status: "demo", approvalRequired: true },
    { name: "RevenueCat", category: "Revenue", status: "demo", approvalRequired: true },
    { name: "Meta Ads", category: "Marketing", status: "demo", approvalRequired: true },
    { name: "Google Ads", category: "Marketing", status: "demo", approvalRequired: true },
    { name: "Garten-Berg", category: "Websites", status: "offline", approvalRequired: true },
    { name: "Cleanz", category: "Operations", status: "ready", approvalRequired: true },
  ],
};
