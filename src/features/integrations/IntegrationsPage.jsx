// src/features/integrations/IntegrationsPage.jsx
//
// Workspace ▸ Integrations — account-level CRM connections.
// v1 ships LeadSquared (key-based); HubSpot/Salesforce/Zoho are teasers.
// Keys are write-only: they're sent on connect and never displayed again.

import React, { useCallback, useEffect, useState } from "react";
import { Link2, Link2Off, Users, Mail, RefreshCw, Circle, LayoutGrid } from "lucide-react";

import { getIntegrations, connectLeadSquared, disconnectLeadSquared } from "@/services/crmService";
import { toast } from "@/lib/toast";
import { confirm } from "@/lib/confirm";

// ── helpers ──────────────────────────────────────────────────────────────

function timeAgo(iso) {
  if (!iso) return "—";
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

const sectionLabel = {
  fontSize: 11, fontWeight: 700, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--ink-400)", marginBottom: 12,
};

const inputStyle = {
  width: "100%", boxSizing: "border-box", padding: "10px 12px",
  border: "1px solid var(--hairline-2)", borderRadius: 10,
  fontSize: 13.5, color: "var(--ink-900)", background: "var(--bg)",
  outline: "none", fontFamily: "inherit",
};

const labelStyle = {
  display: "block", fontSize: 12.5, fontWeight: 600,
  color: "var(--ink-700)", marginBottom: 6,
};

function StatTile({ value, label, accentGreen }) {
  return (
    <div style={{
      flex: 1, minWidth: 0, padding: "16px 18px", borderRadius: 12,
      background: "var(--surface)", border: "1px solid var(--hairline)",
    }}>
      <div style={{
        fontSize: 22, fontWeight: 800, letterSpacing: "-0.01em",
        color: accentGreen ? "var(--green)" : "var(--ink-900)",
        whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
      }}>
        {value}
      </div>
      <div style={{ fontSize: 12, color: "var(--ink-500)", marginTop: 4 }}>{label}</div>
    </div>
  );
}

// ── LeadSquared card ─────────────────────────────────────────────────────

function LeadSquaredCard({ data, onChanged }) {
  const connected = !!data?.connected;
  const hosts = React.useMemo(() => data?.region_hosts || [], [data]);

  const [accessKey, setAccessKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [regionHost, setRegionHost] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!regionHost && hosts.length) setRegionHost(hosts[0].host);
  }, [hosts, regionHost]);

  const handleConnect = async () => {
    if (!accessKey.trim() || !secretKey.trim()) {
      toast.error("Enter both the Access Key and the Secret Key.");
      return;
    }
    setBusy(true);
    try {
      const d = await connectLeadSquared({
        accessKey: accessKey.trim(), secretKey: secretKey.trim(), regionHost,
      });
      toast.success("LeadSquared connected. New leads will sync automatically.");
      setAccessKey(""); setSecretKey("");
      onChanged(d);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't connect LeadSquared.");
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    if (!(await confirm({
      title: "Disconnect LeadSquared?",
      message: "New leads will stop syncing. Already-synced records stay in your CRM.",
      confirmLabel: "Disconnect",
    }))) return;
    setBusy(true);
    try {
      const d = await disconnectLeadSquared();
      toast.success("LeadSquared disconnected.");
      onChanged(d);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't disconnect LeadSquared.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{
      background: "var(--surface)", border: "1px solid var(--hairline)",
      borderRadius: 16, padding: 18,
    }}>
      {/* Header row */}
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12, flexShrink: 0,
          background: "var(--accent-600)", display: "grid", placeItems: "center",
        }}>
          <Users size={22} color="#fff" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15.5, fontWeight: 700, color: "var(--ink-900)" }}>LeadSquared</div>
          <div style={{ fontSize: 13, color: "var(--ink-500)", marginTop: 2 }}>
            Push captured leads as new records — no import, no manual work.
          </div>
        </div>
        <span style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          padding: "5px 12px", borderRadius: 999, fontSize: 12, fontWeight: 700,
          background: connected ? "var(--green-50)" : "var(--ink-200)",
          color: connected ? "var(--green)" : "var(--ink-600)",
          flexShrink: 0,
        }}>
          {connected && (
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--green)" }} />
          )}
          {connected ? "Connected" : "Not connected"}
        </span>
      </div>

      {/* Body */}
      {connected ? (
        <>
          {/* Account row — sunk panel */}
          <div style={{
            display: "flex", alignItems: "center", gap: 12, marginTop: 16,
            padding: "10px 12px", borderRadius: 12,
            background: "var(--surface-sunk)",
          }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8, flexShrink: 0,
              background: "var(--surface)", border: "1px solid var(--hairline)",
              display: "grid", placeItems: "center",
            }}>
              <Mail size={15} style={{ color: "var(--ink-500)" }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)",
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              }}>
                {data.connected_by_email || "Connected account"}
              </div>
              <div style={{ fontSize: 12, color: "var(--ink-500)", marginTop: 1 }}>
                {data.region_host} · {data.stats?.total_synced ?? 0} leads pushed total
              </div>
            </div>
            <button
              type="button" onClick={handleDisconnect} disabled={busy}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "7px 13px", borderRadius: 10, cursor: "pointer",
                fontSize: 12.5, fontWeight: 700, fontFamily: "inherit",
                background: "var(--surface)", color: "var(--red)",
                border: "1px solid var(--red)", opacity: busy ? 0.6 : 1,
                flexShrink: 0,
              }}
            >
              <Link2Off size={13} /> Disconnect
            </button>
          </div>

          {/* Stats */}
          <div style={{ display: "flex", gap: 14, marginTop: 14 }}>
            <StatTile value={data.stats?.total_synced ?? 0} label="Total synced" />
            <StatTile value={data.stats?.this_week ?? 0} label="This week" />
            <StatTile value={timeAgo(data.last_push_at)} label="Last push" accentGreen />
          </div>
          {(data.stats?.failed ?? 0) > 0 && (
            <div style={{ marginTop: 12, fontSize: 12.5, fontWeight: 600, color: "var(--amber)" }}>
              {data.stats.failed} lead{data.stats.failed === 1 ? "" : "s"} failed to sync — they retry automatically.
            </div>
          )}
        </>
      ) : (
        <div style={{ marginTop: 18 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div>
              <label style={labelStyle}>Access Key</label>
              <input
                style={inputStyle} value={accessKey} placeholder="u$r…"
                onChange={(e) => setAccessKey(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div>
              <label style={labelStyle}>Secret Key</label>
              <input
                style={inputStyle} type="password" value={secretKey} placeholder="••••••••••••"
                onChange={(e) => setSecretKey(e.target.value)}
                autoComplete="new-password"
              />
            </div>
          </div>
          <div style={{ marginTop: 14, maxWidth: 360 }}>
            <label style={labelStyle}>Region host</label>
            <select
              style={inputStyle} value={regionHost}
              onChange={(e) => setRegionHost(e.target.value)}
            >
              {hosts.map((h) => (
                <option key={h.host} value={h.host}>{h.host} — {h.label}</option>
              ))}
            </select>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16 }}>
            <button
              type="button" onClick={handleConnect} disabled={busy}
              style={{
                display: "inline-flex", alignItems: "center", gap: 7,
                padding: "10px 16px", borderRadius: 10, cursor: "pointer",
                fontSize: 13.5, fontWeight: 700, fontFamily: "inherit",
                background: "var(--accent-600)", color: "#fff", border: "none",
                opacity: busy ? 0.7 : 1,
              }}
            >
              <Link2 size={15} />
              {busy ? "Verifying keys…" : "Connect LeadSquared"}
            </button>
            <span style={{ fontSize: 12.5, color: "var(--ink-400)" }}>Keys are encrypted at rest.</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Coming-soon cards ────────────────────────────────────────────────────

const COMING_SOON = [
  { key: "hubspot", name: "HubSpot", blurb: "Sync leads to your HubSpot CRM contacts list.", tint: "#F0A48C", icon: Circle },
  { key: "salesforce", name: "Salesforce", blurb: "Push leads as new Leads in your Salesforce org.", tint: "#6BA8E8", icon: Users },
  { key: "zoho", name: "Zoho CRM", blurb: "Create Lead records in Zoho CRM on every capture.", tint: "#E86B6B", icon: LayoutGrid },
];

function ComingSoonCard({ item }) {
  const ItemIcon = item.icon;
  return (
    <div style={{
      background: "var(--surface)", border: "1px solid var(--hairline)",
      borderRadius: 16, padding: 16,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: item.tint,
          display: "grid", placeItems: "center",
        }}>
          <ItemIcon size={17} color="#fff" strokeWidth={2.4} />
        </div>
        <span style={{
          fontSize: 10.5, fontWeight: 700, letterSpacing: "0.04em",
          padding: "3px 10px", borderRadius: 999,
          background: "var(--surface-sunk)", color: "var(--ink-400)",
        }}>
          Soon
        </span>
      </div>
      <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--ink-900)", marginTop: 12 }}>{item.name}</div>
      <div style={{ fontSize: 12.5, color: "var(--ink-500)", marginTop: 4, lineHeight: 1.5 }}>{item.blurb}</div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────

export default function IntegrationsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      setData(await getIntegrations());
    } catch (e) {
      setError(e?.response?.data?.detail || "Couldn't load integrations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ padding: "28px 40px" }}>
      <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: "var(--ink-900)", letterSpacing: "-0.02em" }}>
        Integrations
      </h1>
      <p style={{ margin: "6px 0 26px", fontSize: 14, color: "var(--ink-500)" }}>
        Connect Kylo to your CRM and tools. Leads flow automatically on every capture event.
      </p>

      {loading ? (
        <div style={{
          height: 180, borderRadius: 16, border: "1px solid var(--hairline)",
          background: "var(--surface-sunk)", animation: "pulse 1.4s ease-in-out infinite",
        }} />
      ) : error ? (
        <div style={{
          padding: 18, borderRadius: 16, border: "1px solid var(--hairline)",
          background: "var(--surface)", display: "flex", alignItems: "center", gap: 12,
        }}>
          <span style={{ fontSize: 13.5, color: "var(--ink-600)", flex: 1 }}>{error}</span>
          <button
            type="button" onClick={load}
            style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "8px 13px", borderRadius: 9, cursor: "pointer",
              fontSize: 12.5, fontWeight: 700, fontFamily: "inherit",
              background: "var(--surface)", color: "var(--ink-700)",
              border: "1px solid var(--hairline-2)",
            }}
          >
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      ) : (
        <>
          <div style={sectionLabel}>CRM</div>
          <LeadSquaredCard data={data?.leadsquared} onChanged={setData} />

          <div style={{ ...sectionLabel, marginTop: 30 }}>Coming soon</div>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: 14,
          }}>
            {COMING_SOON.map((c) => <ComingSoonCard key={c.key} item={c} />)}
          </div>
        </>
      )}
    </div>
  );
}
