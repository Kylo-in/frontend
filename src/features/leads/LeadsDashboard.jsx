// src/features/leads/LeadsDashboard.jsx
//
// Leads — the ROI surface. Every contact captured across the website widget,
// Messenger and Instagram, with per-source attribution, filtering, sort,
// list/grid views, a detail drawer and CSV export.
//
// LIVE: wired to leadsService (GET /flows/leads/ + /stats/ + /export/). Filtering,
// sorting, search and the time window are all applied server-side; the headline
// stats come from the stats endpoint. Theme-aware via the app's CSS variables.

import React, { useEffect, useMemo, useState } from "react";
import {
  Search, ChevronDown, ChevronRight, TrendingUp, TrendingDown,
  ArrowUpDown, Download, List, LayoutGrid, Globe,
  UserPlus, Plus, Code2, X, MessageSquare, ArrowUpRight,
  RefreshCw, AlertTriangle,
} from "lucide-react";
import { MessengerIcon, InstagramIcon, WhatsAppIcon } from "../../components/ui/BrandIcons";
import { fetchLeads, fetchLeadStats, downloadLeadsCsv } from "../../services/leadsService";

// ── helpers ──────────────────────────────────────────────────────────────────

function ago(isoStr) {
  if (!isoStr) return "—";
  const s = (Date.now() - new Date(isoStr).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

// Full timestamp for the detail drawer, e.g. "28 Jun 2026, 3:08 PM".
function fmtFull(isoStr) {
  if (!isoStr) return "—";
  const d = new Date(isoStr);
  const mon = d.toLocaleString("en-US", { month: "short" });
  let h = d.getHours();
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${String(d.getDate()).padStart(2, "0")} ${mon} ${d.getFullYear()}, ${h}:${m} ${ap}`;
}

function initials(name) {
  const safe = (name || "?").trim() || "?";
  return safe.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

// Stable, pleasant avatar gradient seeded from the name (same idiom as the
// conversations inbox, so a person looks identical across surfaces).
function avatarHue(name) {
  const s = (name || "?").trim() || "?";
  return (s.charCodeAt(0) * 41 + (s.charCodeAt(1) || 0) * 7) % 360;
}

// Per-agent accent dot — stable hash into a small palette.
const AGENT_PALETTE = ["#0d7fff", "#7C5CFF", "#f59e0b", "#16a34a", "#e1306c", "#0891b2"];
function agentColor(name) {
  let h = 0;
  for (let i = 0; i < (name || "").length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AGENT_PALETTE[h % AGENT_PALETTE.length];
}

// ── source attribution (keys match the backend LeadCapture.source values) ─────
const SOURCE_META = {
  widget:    { label: "Website",   long: "Website widget", Icon: Globe,         color: "#0a63d6", neutral: true },
  messenger: { label: "Messenger", long: "Messenger",      Icon: MessengerIcon, color: "#0084ff" },
  instagram: { label: "Instagram", long: "Instagram DM",   Icon: InstagramIcon, color: "#e1306c" },
  whatsapp:  { label: "WhatsApp",  long: "WhatsApp",       Icon: WhatsAppIcon,  color: "#25D366" },
  api:       { label: "API",       long: "API",            Icon: Globe,         color: "#0a63d6", neutral: true },
};

const TIME_WINDOWS = {
  all: "All time",
  d1:  "Last 24 hours",
  d7:  "Last 7 days",
  d30: "Last 30 days",
};

// Pick a clean title + subtitle so a nameless lead doesn't show the same email
// twice (title falls back to email/phone; the subtitle is the next distinct one).
function leadIdentity(l) {
  const title = l.name || l.email || l.phone || "Lead";
  const subtitle = [l.email, l.phone].find((v) => v && v !== title) || "";
  return { title, subtitle };
}

// API lead → the view model the table / drawer consume.
function mapLead(l) {
  return {
    id: l.id,
    name: l.name || l.email || "Lead",
    email: l.email || "",
    phone: l.phone || "",
    company: l.company || "",
    notes: l.notes || "",
    source: l.source || "widget",
    sourceLabel: l.source_label || "",
    sources: (Array.isArray(l.sources) && l.sources.length ? l.sources : [l.source || "widget"]),
    captureCount: l.capture_count || 1,
    lastSeen: l.last_seen_at || l.captured_at,
    touchpoints: Array.isArray(l.touchpoints) ? l.touchpoints : [],
    agent: l.agent_name || "—",
    agentId: l.agent_id,
    capturedAt: l.captured_at,
    conversationId: l.conversation_id || null,
  };
}

// ── atoms ────────────────────────────────────────────────────────────────────

function Avatar({ name, size = 38, radius = 11 }) {
  const hue = avatarHue(name);
  return (
    <div style={{
      width: size, height: size, borderRadius: radius, flexShrink: 0,
      background: `linear-gradient(135deg, hsl(${hue},65%,55%), hsl(${(hue + 35) % 360},70%,48%))`,
      display: "grid", placeItems: "center", color: "#fff",
      fontSize: size * 0.36, fontWeight: 700,
    }}>{initials(name)}</div>
  );
}

function SourcePill({ source, long = false, label }) {
  const m = SOURCE_META[source];
  const Icon = m?.Icon || Globe;
  const neutral = !m || m.neutral;
  const text = long ? (m?.long || label || source) : (m?.label || label || source);
  return (
    <span className="lead-pill" style={{
      background: neutral ? "var(--surface-sunk)" : `color-mix(in oklch, ${m.color} 16%, transparent)`,
      color: neutral ? "var(--ink-700)" : m.color,
    }}>
      <Icon size={13} strokeWidth={2.2} />
      {text}
    </span>
  );
}

function AgentTag({ name }) {
  return (
    <span className="lead-agent-tag">
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: agentColor(name), flexShrink: 0 }} />
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
    </span>
  );
}

function StatCard({ s }) {
  return (
    <div className="leads-stat">
      <div className="lbl">
        {s.label}
        {s.delta != null && (
          <span className={`leads-delta ${s.dir}`}>
            {s.dir === "up" ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
            {s.delta}
          </span>
        )}
      </div>
      <div className={`val${s.small ? " sm" : ""}`}>{s.value}</div>
      <div className="sub">
        {s.dot && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--ink-400)", display: "inline-block", marginRight: 6 }} />}
        {s.sub}
      </div>
    </div>
  );
}

function StatSkeleton() {
  return (
    <div className="leads-stat">
      <div className="lead-shim" style={{ width: "45%", height: 12 }} />
      <div className="lead-shim" style={{ width: "35%", height: 26, marginTop: 12 }} />
      <div className="lead-shim" style={{ width: "60%", height: 11, marginTop: 12 }} />
    </div>
  );
}

function Select({ value, onChange, options }) {
  return (
    <div className="lead-select">
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <ChevronDown size={14} />
    </div>
  );
}

// ── table + grid ─────────────────────────────────────────────────────────────

function HeaderRow({ onSort, sortDir }) {
  return (
    <div className="lead-row head" role="row">
      <div>Lead</div>
      <div className="lead-company">Company</div>
      <div>Source</div>
      <div className="lead-agent">Agent</div>
      <button className="lead-sort" onClick={onSort} title="Sort by captured date">
        Captured <ChevronDown size={13} style={{ transform: sortDir === "asc" ? "rotate(180deg)" : "none", transition: "transform 120ms" }} />
      </button>
      <div />
    </div>
  );
}

function DataRow({ lead, onClick }) {
  const ident = leadIdentity(lead);
  return (
    <div
      className="lead-row"
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }}
    >
      <div className="lead-id">
        <Avatar name={ident.title} />
        <div style={{ minWidth: 0 }}>
          <div className="nm">{ident.title}</div>
          {ident.subtitle && <div className="em">{ident.subtitle}</div>}
        </div>
      </div>
      <div className="lead-company lead-muted">{lead.company || "—"}</div>
      <div className="lead-sources">
        <SourcePill source={lead.sources[0]} label={lead.sourceLabel} />
        {lead.sources.length > 1 && (
          <span className="lead-srcmore" title={lead.sources.join(", ")}>+{lead.sources.length - 1}</span>
        )}
      </div>
      <div className="lead-agent"><AgentTag name={lead.agent} /></div>
      <div className="lead-time">{ago(lead.capturedAt)}</div>
      <div className="lead-chev"><ChevronRight size={16} /></div>
    </div>
  );
}

function LeadCard({ lead, onClick }) {
  const ident = leadIdentity(lead);
  return (
    <div
      className="lead-card"
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }}
    >
      <div className="lead-card-top">
        <Avatar name={ident.title} size={40} radius={12} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="nm">{ident.title}</div>
          {ident.subtitle && <div className="em">{ident.subtitle}</div>}
        </div>
        <ChevronRight size={16} style={{ color: "var(--ink-300)", flexShrink: 0 }} />
      </div>
      <div className="lead-card-meta">
        <span className="lead-sources">
          <SourcePill source={lead.sources[0]} label={lead.sourceLabel} />
          {lead.sources.length > 1 && (
            <span className="lead-srcmore" title={lead.sources.join(", ")}>+{lead.sources.length - 1}</span>
          )}
        </span>
        <span className="lead-time">{ago(lead.capturedAt)}</span>
      </div>
      <div className="lead-card-foot">
        <AgentTag name={lead.agent} />
        {lead.company && <span className="lead-muted" style={{ fontSize: 12 }}>{lead.company}</span>}
      </div>
    </div>
  );
}

function RowSkeleton() {
  return (
    <div className="lead-row" style={{ cursor: "default" }}>
      <div className="lead-id">
        <div className="lead-shim" style={{ width: 38, height: 38, borderRadius: 11 }} />
        <div style={{ flex: 1 }}>
          <div className="lead-shim" style={{ width: "55%", height: 12 }} />
          <div className="lead-shim" style={{ width: "70%", height: 10, marginTop: 6 }} />
        </div>
      </div>
      <div className="lead-company"><div className="lead-shim" style={{ width: "60%", height: 11 }} /></div>
      <div><div className="lead-shim" style={{ width: 84, height: 20, borderRadius: 100 }} /></div>
      <div className="lead-agent"><div className="lead-shim" style={{ width: "70%", height: 11 }} /></div>
      <div><div className="lead-shim" style={{ width: 48, height: 11, marginLeft: "auto" }} /></div>
      <div />
    </div>
  );
}

// ── sample data for the locked (paywalled) preview ───────────────────────────
// Rendered ONLY behind FeatureGate's blur when <LeadsDashboard preview /> is
// shown to an ungated plan — purely illustrative, never any API call.
const _now = Date.now();
const _iso = (ms) => new Date(_now - ms).toISOString();
const _MIN = 60000, _HR = 3600000, _DAY = 86400000;

const SAMPLE_STATS = {
  total: 1248, total_delta_pct: 12,
  this_month: 327, month_delta_pct: 18,
  this_week: 86, week_delta_pct: 7,
  top_source: { label: "Website", pct: 54 },
  agents: [],
};

const SAMPLE_LEADS = [
  { id: "s1", name: "Aarav Mehta",  email: "aarav.mehta@acme.io",    phone: "+91 98200 11223", company: "Acme Retail", notes: "Asked about the Growth plan and onboarding timeline.", source: "widget",    sourceLabel: "Website widget", sources: ["widget", "messenger"], captureCount: 3, lastSeen: _iso(18 * _MIN), touchpoints: [], agent: "Sales Assistant", agentId: "a1", capturedAt: _iso(18 * _MIN), conversationId: null },
  { id: "s2", name: "Priya Nair",   email: "priya@brightlabs.co",     phone: "+91 90040 55667", company: "Bright Labs", notes: "Wants a demo for her team.", source: "instagram", sourceLabel: "Instagram DM", sources: ["instagram"], captureCount: 1, lastSeen: _iso(2 * _HR), touchpoints: [], agent: "Support Bot", agentId: "a2", capturedAt: _iso(2 * _HR), conversationId: null },
  { id: "s3", name: "Daniel Cooper", email: "d.cooper@northwind.com", phone: "", company: "Northwind", notes: "", source: "messenger", sourceLabel: "Messenger", sources: ["messenger"], captureCount: 2, lastSeen: _iso(6 * _HR), touchpoints: [], agent: "Sales Assistant", agentId: "a1", capturedAt: _iso(6 * _HR), conversationId: null },
  { id: "s4", name: "Sofia Rossi",  email: "sofia.rossi@gmail.com",   phone: "+39 333 778 9921", company: "", notes: "Pricing for 5 seats.", source: "widget", sourceLabel: "Website widget", sources: ["widget"], captureCount: 1, lastSeen: _iso(1 * _DAY), touchpoints: [], agent: "Support Bot", agentId: "a2", capturedAt: _iso(1 * _DAY), conversationId: null },
  { id: "s5", name: "Marcus Lee",   email: "marcus@foundryhq.com",    phone: "+1 415 555 0148", company: "Foundry HQ", notes: "Integration questions.", source: "widget", sourceLabel: "Website widget", sources: ["widget", "instagram"], captureCount: 4, lastSeen: _iso(2 * _DAY), touchpoints: [], agent: "Sales Assistant", agentId: "a1", capturedAt: _iso(2 * _DAY), conversationId: null },
  { id: "s6", name: "Hana Suzuki",  email: "hana.suzuki@kk.jp",       phone: "", company: "KK Trading", notes: "", source: "instagram", sourceLabel: "Instagram DM", sources: ["instagram"], captureCount: 1, lastSeen: _iso(3 * _DAY), touchpoints: [], agent: "Support Bot", agentId: "a2", capturedAt: _iso(3 * _DAY), conversationId: null },
];

// ── main ─────────────────────────────────────────────────────────────────────

export default function LeadsDashboard({ preview = false }) {
  // data — seeded with illustrative sample data in the locked preview so the
  // teaser behind the paywall blur looks like a real, populated page.
  const [leads, setLeads] = useState(preview ? SAMPLE_LEADS : []);
  const [count, setCount] = useState(preview ? SAMPLE_LEADS.length : 0);
  const [stats, setStats] = useState(preview ? SAMPLE_STATS : null);
  const [loading, setLoading] = useState(!preview);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // filters
  const [search, setSearch] = useState("");
  const [debSearch, setDebSearch] = useState("");
  const [source, setSource] = useState("all");
  const [agent, setAgent] = useState("all");
  const [window_, setWindow] = useState("all");
  const [sortDir, setSortDir] = useState("desc"); // desc = newest first
  const [view, setView] = useState("list");
  // Track the open lead by id (not the object) so the drawer re-reads live data
  // after a refresh/refetch instead of showing a stale snapshot.
  const [selectedId, setSelectedId] = useState(null);

  // Debounce the search box so we don't refetch on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const params = useMemo(() => {
    const p = { page_size: 200 };
    if (source !== "all") p.source = source;
    if (agent !== "all") p.agent = agent;
    if (window_ !== "all") p.window = window_;
    if (debSearch.trim()) p.search = debSearch.trim();
    if (sortDir === "asc") p.ordering = "oldest";
    return p;
  }, [source, agent, window_, debSearch, sortDir]);

  // Fetch the (server-filtered) list whenever filters change.
  useEffect(() => {
    if (preview) return;            // locked preview: sample data only, no API
    let cancelled = false;
    setLoading(true);
    setError(false);
    fetchLeads(params)
      .then((data) => {
        if (cancelled) return;
        const results = Array.isArray(data) ? data : (data?.results || []);
        setLeads(results.map(mapLead));
        setCount(data?.count ?? results.length);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError(true);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [params, reloadKey, preview]);

  // Headline stats (independent of the table filters).
  useEffect(() => {
    if (preview) return;            // locked preview: sample stats only, no API
    let cancelled = false;
    fetchLeadStats()
      .then((d) => { if (!cancelled) setStats(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [reloadKey, preview]);

  const agentOptions = useMemo(() => ([
    { value: "all", label: "All agents" },
    ...((stats?.agents) || []).map((a) => ({ value: a.id, label: a.name })),
  ]), [stats]);

  const statCards = useMemo(() => {
    if (!stats) return [];
    const delta = (p) => (p == null ? null : `${Math.abs(p)}%`);
    const dir = (p) => ((p ?? 0) >= 0 ? "up" : "down");
    return [
      { label: "Total leads", value: String(stats.total ?? 0), delta: delta(stats.total_delta_pct), dir: dir(stats.total_delta_pct), sub: "all-time captured" },
      { label: "This month",  value: String(stats.this_month ?? 0), delta: delta(stats.month_delta_pct), dir: dir(stats.month_delta_pct), sub: "vs. last month" },
      { label: "This week",   value: String(stats.this_week ?? 0), delta: delta(stats.week_delta_pct), dir: dir(stats.week_delta_pct), sub: "last 7 days" },
      { label: "Top source",  value: stats.top_source ? stats.top_source.label : "—", small: true, dot: !!stats.top_source, sub: stats.top_source ? `${stats.top_source.pct}% of all leads` : "no leads yet" },
    ];
  }, [stats]);

  const toggleSort = () => setSortDir((d) => (d === "desc" ? "asc" : "desc"));
  const hasFilters = source !== "all" || agent !== "all" || window_ !== "all" || !!debSearch.trim();

  return (
    <>
    <div className="leads-scroll">
      <style>{LEADS_CSS}</style>
      <div className="leads">

        {/* Header */}
        <div className="leads-head">
          <h1>Leads</h1>
          <p>Every contact your agents have captured — across the website widget, WhatsApp, Messenger and Instagram.</p>
        </div>

        {/* Stat cards */}
        <div className="leads-stats">
          {stats
            ? statCards.map((s) => <StatCard key={s.label} s={s} />)
            : [0, 1, 2, 3].map((i) => <StatSkeleton key={i} />)}
        </div>

        {/* Toolbar */}
        <div className="leads-toolbar">
          <div className="lead-search">
            <Search size={15} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email…"
            />
          </div>

          <Select value={source} onChange={setSource} options={[
            { value: "all", label: "All sources" },
            { value: "widget", label: "Website" },
            { value: "whatsapp", label: "WhatsApp" },
            { value: "messenger", label: "Messenger" },
            { value: "instagram", label: "Instagram" },
          ]} />

          <Select value={agent} onChange={setAgent} options={agentOptions} />

          <Select value={window_} onChange={setWindow} options={
            Object.entries(TIME_WINDOWS).map(([k, v]) => ({ value: k, label: v }))
          } />

          <button className="lead-btn" onClick={toggleSort}>
            <ArrowUpDown size={14} />
            {sortDir === "desc" ? "Newest" : "Oldest"}
          </button>

          <div className="lead-viewtoggle">
            <button className={view === "list" ? "on" : ""} onClick={() => setView("list")} title="List view"><List size={15} /></button>
            <button className={view === "grid" ? "on" : ""} onClick={() => setView("grid")} title="Grid view"><LayoutGrid size={15} /></button>
          </div>

          <button className="lead-btn" onClick={() => setReloadKey((k) => k + 1)} title="Refresh" disabled={loading}>
            <RefreshCw size={14} style={loading ? { animation: "leadSpin 0.8s linear infinite" } : undefined} />
          </button>

          <button className="lead-btn primary" onClick={() => { if (!preview) downloadLeadsCsv(params); }} disabled={!leads.length}>
            <Download size={14} />
            Export CSV
          </button>
        </div>

        {/* Body */}
        {error ? (
          <div className="leads-none">
            <AlertTriangle size={20} style={{ color: "var(--amber)", marginBottom: 8 }} />
            <div>Couldn't load your leads.</div>
            <button className="lead-btn" style={{ margin: "12px auto 0" }} onClick={() => setReloadKey((k) => k + 1)}>
              <RefreshCw size={13} /> Retry
            </button>
          </div>
        ) : view === "list" ? (
          <div className="leads-table" role="table">
            <HeaderRow onSort={toggleSort} sortDir={sortDir} />
            {loading
              ? [0, 1, 2, 3, 4].map((i) => <RowSkeleton key={i} />)
              : leads.length === 0
                ? <div className="leads-none" style={{ border: "none" }}>{hasFilters ? "No leads match your filters." : "No leads captured yet."}</div>
                : leads.map((l) => <DataRow key={l.id} lead={l} onClick={() => setSelectedId(l.id)} />)}
          </div>
        ) : loading ? (
          <div className="leads-none" style={{ border: "none" }}>Loading…</div>
        ) : leads.length === 0 ? (
          <div className="leads-none">{hasFilters ? "No leads match your filters." : "No leads captured yet."}</div>
        ) : (
          <div className="leads-grid">
            {leads.map((l) => <LeadCard key={l.id} lead={l} onClick={() => setSelectedId(l.id)} />)}
          </div>
        )}

        {!loading && !error && count > leads.length && (
          <div className="leads-foot">Showing {leads.length} of {count}. Refine with filters or search to narrow down.</div>
        )}
      </div>
    </div>
    {selectedId && leads.find((l) => l.id === selectedId) &&
      <LeadDrawer lead={leads.find((l) => l.id === selectedId)} onClose={() => setSelectedId(null)} />}
    </>
  );
}

// ── detail drawer ────────────────────────────────────────────────────────────

function LeadDrawer({ lead, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const convHref = lead.conversationId
    ? `/conversations?c=${lead.conversationId}`
    : "/conversations";
  const ident = leadIdentity(lead);

  return (
    <>
      <div className="lead-scrim" onClick={onClose} />
      <aside className="lead-drawer" role="dialog" aria-modal="true" aria-label={`Lead — ${ident.title}`}>
        <div className="lead-drawer-head">
          <Avatar name={ident.title} size={44} radius={12} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="nm">{ident.title}</div>
            {ident.subtitle && <div className="em">{ident.subtitle}</div>}
          </div>
          <button className="lead-drawer-x" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>

        <div className="lead-drawer-body">
          <section>
            <div className="lead-k">{lead.sources.length > 1 ? "Sources" : "Source"}</div>
            <div className="lead-srcrow">
              {lead.sources.map((s) => <SourcePill key={s} source={s} long />)}
            </div>
            <div className="lead-touch">
              Captured {lead.captureCount} time{lead.captureCount === 1 ? "" : "s"} from {lead.sources.length} source{lead.sources.length === 1 ? "" : "s"} · first seen {ago(lead.capturedAt)}
            </div>
            {lead.touchpoints.length > 0 && (
              <div className="lead-timeline">
                {[...lead.touchpoints].reverse().map((t, i) => (
                  <div className="lead-tp" key={i}>
                    <div className="lead-tp-top">
                      <SourcePill source={t.source || "widget"} />
                      <span className="lead-tp-at">{t.at ? ago(t.at) : ""}</span>
                    </div>
                    {t.event === "catalog_view" && t.item ? (
                      <div className="lead-tp-note">Asked about “{t.item}”</div>
                    ) : t.event === "catalog_browse" && (t.items || []).length ? (
                      // One grouped row per browse turn — never a row per card.
                      <div className="lead-tp-note">
                        Browsed {t.items.filter(Boolean).slice(0, 3).join(", ")}
                        {t.items.length > 3 ? ` +${t.items.length - 3} more` : ""}
                      </div>
                    ) : !t.event ? (
                      // A capture touchpoint (no event) — label it so it isn't
                      // mistaken for a duplicate of an "asked about" interest row.
                      <div className="lead-tp-note">Shared contact details</div>
                    ) : null}
                    <div className="lead-tp-bot">
                      {t.agent ? <AgentTag name={t.agent} /> : <span />}
                      {t.conversation_id && (
                        <a className="lead-tp-link" href={`/conversations?c=${t.conversation_id}`}>
                          View conversation <ArrowUpRight size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="lead-2col">
            <div>
              <div className="lead-k">Phone</div>
              <div className="lead-v accent">{lead.phone || "—"}</div>
            </div>
            <div>
              <div className="lead-k">Company</div>
              <div className="lead-v">{lead.company || "—"}</div>
            </div>
          </div>

          <div className="lead-2col">
            <div>
              <div className="lead-k">Captured by</div>
              <div className="lead-v"><AgentTag name={lead.agent} /></div>
            </div>
            <div>
              <div className="lead-k">Captured</div>
              <div className="lead-v">{fmtFull(lead.capturedAt)}</div>
            </div>
          </div>

          <section>
            <div className="lead-k">Notes</div>
            <div className="lead-notes" style={lead.notes ? undefined : { color: "var(--ink-400)", fontStyle: "italic" }}>
              {lead.notes || "No notes yet."}
            </div>
          </section>

          {lead.conversationId ? (
            <a className="lead-viewconv" href={convHref}>
              <MessageSquare size={15} />
              View conversation
              <ArrowUpRight size={15} style={{ marginLeft: "auto" }} />
            </a>
          ) : (
            <div className="lead-viewconv" style={{ color: "var(--ink-400)", cursor: "default", borderStyle: "dashed" }}>
              <MessageSquare size={15} />
              No linked conversation
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

// ── empty / first-run state ──────────────────────────────────────────────────

export function LeadsEmpty() {
  const primaryBtn = {
    display: "inline-flex", alignItems: "center", gap: 6, padding: "10px 16px",
    borderRadius: 10, fontSize: 13, fontWeight: 700, border: "none",
    background: "var(--accent)", color: "#fff", textDecoration: "none",
  };
  const ghostBtn = {
    display: "inline-flex", alignItems: "center", gap: 6, padding: "10px 16px",
    borderRadius: 10, fontSize: 13, fontWeight: 600, border: "1px solid var(--hairline-2)",
    background: "var(--surface)", color: "var(--ink-700)", textDecoration: "none",
  };
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", background: "var(--bg)" }}>
      <div style={{ padding: "20px 28px", borderBottom: "1px solid var(--hairline)", background: "var(--surface)" }}>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--ink-900)" }}>Leads</h1>
      </div>
      <div style={{ flex: 1, display: "grid", placeItems: "center", padding: 24, position: "relative", overflow: "hidden" }}>
        <div aria-hidden style={{ position: "absolute", width: 520, height: 520, borderRadius: "50%", border: "1px solid var(--hairline)", opacity: 0.7 }} />
        <div aria-hidden style={{ position: "absolute", width: 360, height: 360, borderRadius: "50%", border: "1px solid var(--hairline)", opacity: 0.7 }} />
        <div style={{ position: "relative", textAlign: "center", maxWidth: 460 }}>
          <div style={{ width: 60, height: 60, borderRadius: 16, background: "var(--accent-50)", color: "var(--accent)", display: "grid", placeItems: "center", margin: "0 auto 18px" }}>
            <UserPlus size={26} />
          </div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "var(--ink-900)" }}>No leads yet</h2>
          <p style={{ margin: "10px 0 22px", fontSize: 13.5, lineHeight: 1.6, color: "var(--ink-500)" }}>
            When your agent captures a visitor's contact details — on your website, WhatsApp, Messenger or Instagram — every lead lands here, attributed to its source.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <a href="/chatbots" style={primaryBtn}><Plus size={15} /> Create an agent</a>
            <a href="/chatbots" style={ghostBtn}><Code2 size={15} /> Get embed code</a>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── scoped styles ────────────────────────────────────────────────────────────
const LEADS_CSS = `
.leads-scroll { flex: 1; overflow: auto; background: var(--bg); }
.leads { padding: 28px 32px 64px; max-width: 1360px; margin: 0 auto; }

.leads-head h1 { margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.02em; color: var(--ink-900); }
.leads-head p { margin: 6px 0 0; font-size: 13.5px; color: var(--ink-500); line-height: 1.5; max-width: 680px; }

.leads-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin: 22px 0 18px; }
.leads-stat { background: var(--surface); border: 1px solid var(--hairline); border-radius: var(--r-md); padding: 16px 18px; }
.leads-stat .lbl { font-size: 12.5px; color: var(--ink-500); font-weight: 600; }
.leads-stat .val { font-size: 30px; font-weight: 700; letter-spacing: -0.02em; color: var(--ink-900); margin-top: 10px; line-height: 1; }
.leads-stat .val.sm { font-size: 21px; letter-spacing: -0.01em; }
.leads-stat .sub { display: flex; align-items: center; font-size: 12px; color: var(--ink-500); margin-top: 9px; }
.leads-delta { float: right; display: inline-flex; align-items: center; gap: 3px; font-size: 12px; font-weight: 700; }
.leads-delta.up { color: var(--green); } .leads-delta.down { color: var(--red); }

.leads-toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.lead-search { position: relative; flex: 1 1 220px; min-width: 200px; max-width: 320px; }
.lead-search svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--ink-400); pointer-events: none; }
.lead-search input { width: 100%; box-sizing: border-box; padding: 9px 12px 9px 34px; border-radius: 10px; border: 1px solid var(--hairline-2); background: var(--surface); color: var(--ink-900); font-size: 13px; outline: none; }
.lead-search input::placeholder { color: var(--ink-400); }
.lead-search input:focus { border-color: var(--accent); }

.lead-select { position: relative; display: inline-flex; align-items: center; }
.lead-select select { appearance: none; -webkit-appearance: none; padding: 9px 30px 9px 12px; border-radius: 10px; border: 1px solid var(--hairline-2); background: var(--surface); color: var(--ink-800); font-size: 13px; font-weight: 500; cursor: pointer; outline: none; }
.lead-select select:focus { border-color: var(--accent); }
.lead-select svg { position: absolute; right: 10px; color: var(--ink-400); pointer-events: none; }

.lead-btn { display: inline-flex; align-items: center; gap: 6px; padding: 9px 13px; border-radius: 10px; border: 1px solid var(--hairline-2); background: var(--surface); color: var(--ink-700); font-size: 13px; font-weight: 600; cursor: pointer; white-space: nowrap; transition: background 120ms, border-color 120ms; }
.lead-btn:hover { background: var(--surface-sunk); }
.lead-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.lead-btn.primary { background: var(--accent); color: #fff; border-color: transparent; box-shadow: inset 0 1px 0 rgba(255,255,255,0.18), 0 1px 2px rgba(15,23,42,0.10); }
.lead-btn.primary:hover { background: var(--accent-600); }
.lead-btn.primary:disabled { background: var(--accent); }

.lead-viewtoggle { display: inline-flex; background: var(--surface-sunk); border: 1px solid var(--hairline); border-radius: 9px; padding: 3px; margin-left: auto; }
.lead-viewtoggle button { display: grid; place-items: center; width: 30px; height: 28px; border-radius: 6px; border: none; background: transparent; color: var(--ink-500); cursor: pointer; }
.lead-viewtoggle button.on { background: var(--surface); color: var(--ink-900); box-shadow: 0 1px 2px rgba(15,23,42,0.06); }

.leads-table { background: var(--surface); border: 1px solid var(--hairline); border-radius: var(--r-md); overflow: hidden; }
.lead-row { display: grid; grid-template-columns: minmax(220px, 2.2fr) minmax(120px, 1.1fr) 132px minmax(140px, 1.2fr) 96px 28px; align-items: center; gap: 12px; padding: 12px 16px; border-top: 1px solid var(--hairline); }
.lead-row:not(.head) { cursor: pointer; transition: background 110ms; }
.lead-row:not(.head):hover { background: var(--surface-sunk); }
.lead-row.head { border-top: none; background: var(--surface); }
.lead-row.head > div, .lead-row.head > button { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink-400); }
.lead-sort { display: inline-flex; align-items: center; justify-content: flex-end; gap: 3px; border: none; background: none; cursor: pointer; text-align: right; }
.lead-sort:hover { color: var(--ink-700) !important; }

.lead-id { display: flex; align-items: center; gap: 11px; min-width: 0; }
.lead-id .nm { font-size: 14px; font-weight: 600; color: var(--ink-900); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lead-id .em { font-size: 12px; color: var(--ink-500); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lead-muted { color: var(--ink-500); font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lead-time { font-size: 12.5px; color: var(--ink-500); text-align: right; white-space: nowrap; }
.lead-chev { display: grid; place-items: center; color: var(--ink-300); }

.lead-pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px; border-radius: 100px; font-size: 12px; font-weight: 600; white-space: nowrap; }
.lead-agent-tag { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; color: var(--ink-700); font-weight: 500; min-width: 0; }
.lead-sources { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
.lead-srcmore { font-size: 11px; font-weight: 700; color: var(--ink-500); background: var(--surface-sunk); border: 1px solid var(--hairline); border-radius: 100px; padding: 1px 6px; flex-shrink: 0; cursor: default; }
.lead-srcrow { display: flex; flex-wrap: wrap; gap: 6px; }
.lead-touch { font-size: 12px; color: var(--ink-500); margin-top: 10px; }
.lead-timeline { display: flex; flex-direction: column; gap: 14px; margin-top: 14px; padding-left: 14px; border-left: 2px solid var(--hairline); }
.lead-tp { display: flex; flex-direction: column; gap: 6px; position: relative; }
.lead-tp::before { content: ""; position: absolute; left: -19px; top: 5px; width: 8px; height: 8px; border-radius: 50%; background: var(--surface); border: 2px solid var(--hairline-2); }
.lead-tp-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.lead-tp-at { font-size: 12px; color: var(--ink-400); white-space: nowrap; }
.lead-tp-bot { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.lead-tp-link { display: inline-flex; align-items: center; gap: 3px; font-size: 12px; font-weight: 600; color: var(--accent); text-decoration: none; white-space: nowrap; }
.lead-tp-link:hover { text-decoration: underline; }
.lead-tp-note { font-size: 12.5px; font-weight: 600; color: var(--ink-700, var(--ink-500)); line-height: 1.4; }
@keyframes leadSpin { to { transform: rotate(360deg); } }

.leads-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
.lead-card { background: var(--surface); border: 1px solid var(--hairline); border-radius: var(--r-md); padding: 16px; cursor: pointer; transition: border-color 120ms, box-shadow 120ms; }
.lead-card:hover { border-color: var(--hairline-2); box-shadow: var(--shadow-sm); }
.lead-card-top { display: flex; align-items: center; gap: 12px; }
.lead-card-top .nm { font-size: 14.5px; font-weight: 700; color: var(--ink-900); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lead-card-top .em { font-size: 12px; color: var(--ink-500); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lead-card-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 14px 0 12px; }
.lead-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-top: 12px; border-top: 1px solid var(--hairline); }

.leads-none { background: var(--surface); border: 1px dashed var(--hairline-2); border-radius: var(--r-md); padding: 48px; text-align: center; color: var(--ink-500); font-size: 13.5px; }
.leads-foot { margin-top: 14px; text-align: center; font-size: 12.5px; color: var(--ink-400); }

.lead-shim { background: var(--surface-sunk); border-radius: 6px; animation: leadShim 1.3s ease-in-out infinite; }
@keyframes leadShim { 0%,100% { opacity: 0.55; } 50% { opacity: 1; } }

/* ── detail drawer ─────────────────────────────────────────── */
@keyframes leadDrawerIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
@keyframes leadScrimIn { from { opacity: 0; } to { opacity: 1; } }
.lead-scrim { position: fixed; inset: 0; z-index: 1000; background: rgba(9, 9, 11, 0.32); animation: leadScrimIn 160ms ease; }
.lead-drawer { position: fixed; top: 0; right: 0; bottom: 0; width: 432px; max-width: 92vw; z-index: 1001; background: var(--surface); border-left: 1px solid var(--hairline); box-shadow: var(--shadow-lg); display: flex; flex-direction: column; animation: leadDrawerIn 240ms cubic-bezier(0.22, 0.61, 0.36, 1); }
.lead-drawer-head { display: flex; align-items: center; gap: 13px; padding: 18px 20px; border-bottom: 1px solid var(--hairline); flex-shrink: 0; }
.lead-drawer-head .nm { font-size: 16px; font-weight: 700; color: var(--ink-900); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lead-drawer-head .em { font-size: 13px; color: var(--ink-500); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lead-drawer-x { width: 32px; height: 32px; border-radius: 8px; display: grid; place-items: center; border: none; background: none; color: var(--ink-500); cursor: pointer; flex-shrink: 0; transition: background 120ms, color 120ms; }
.lead-drawer-x:hover { background: var(--surface-sunk); color: var(--ink-900); }
.lead-drawer-body { flex: 1; overflow-y: auto; padding: 22px 20px; display: flex; flex-direction: column; gap: 22px; }
.lead-k { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink-400); margin-bottom: 9px; }
.lead-v { font-size: 13.5px; color: var(--ink-800); font-weight: 500; word-break: break-word; }
.lead-v.accent { color: var(--accent); font-weight: 600; }
.lead-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
.lead-notes { font-size: 13px; line-height: 1.6; color: var(--ink-700); background: var(--surface-sunk); border: 1px solid var(--hairline); border-radius: 10px; padding: 12px 14px; }
.lead-viewconv { display: flex; align-items: center; gap: 8px; margin-top: 2px; padding: 11px 14px; border: 1px solid var(--hairline-2); border-radius: 10px; background: var(--surface); color: var(--ink-800); font-size: 13.5px; font-weight: 600; cursor: pointer; text-decoration: none; transition: background 120ms, border-color 120ms, color 120ms; }
a.lead-viewconv:hover { background: var(--surface-sunk); border-color: var(--accent); color: var(--accent); }

/* Hiding a grid child reflows the rest, so the column count must track the
   number of VISIBLE cells at each breakpoint. */
@media (max-width: 1000px) {
  .leads-stats { grid-template-columns: repeat(2, 1fr); }
  .lead-row { grid-template-columns: minmax(170px, 2fr) 132px minmax(130px, 1.2fr) 96px 28px; }
  .lead-company { display: none; }
}
@media (max-width: 680px) {
  .leads { padding: 20px 18px 56px; }
  .lead-row { grid-template-columns: 1fr 120px 78px 28px; }
  .lead-agent { display: none; }
  .lead-search { max-width: none; }
}
`;
