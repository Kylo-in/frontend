// src/features/team/TeamPage.jsx
//
// Team management. Account owners add existing Kylo users by email and grant
// per-member chatbot permissions (create / edit / delete). Members who open
// this page see a read-only summary of their own access.
import React, { useEffect, useState, useCallback } from "react";
import { Users, Plus, Trash2, ShieldCheck, Loader2 } from "lucide-react";
import { toast } from "@/lib/toast";
import {
  getTeam, addTeamMember, updateTeamMember, removeTeamMember,
} from "@/services/teamService";

const PERMS = [
  { key: "can_create", label: "Create" },
  { key: "can_edit",   label: "Edit" },
  { key: "can_delete", label: "Delete" },
];

function initials(email = "", name = "") {
  const base = (name || email || "?").trim();
  return base.slice(0, 2).toUpperCase();
}

function PermToggle({ checked, onChange, disabled, label }) {
  return (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--ink-700)", cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.6 : 1 }}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        style={{ accentColor: "var(--accent)", width: 15, height: 15, cursor: disabled ? "default" : "pointer" }}
      />
      {label}
    </label>
  );
}

export default function TeamPage() {
  const [data, setData] = useState(null);   // null = loading
  const [error, setError] = useState(false);

  // Add-member form
  const [email, setEmail] = useState("");
  const [newPerms, setNewPerms] = useState({ can_create: false, can_edit: true, can_delete: false });
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      setData(await getTeam());
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const isOwner = data?.role === "owner";
  const members = data?.members || [];

  const handleAdd = async (e) => {
    e.preventDefault();
    const addr = email.trim().toLowerCase();
    if (!addr) return;
    setAdding(true);
    try {
      await addTeamMember({ email: addr, ...newPerms });
      setEmail("");
      setNewPerms({ can_create: false, can_edit: true, can_delete: false });
      toast.success("Member added.");
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Could not add member.");
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (m, key, value) => {
    setBusyId(m.id);
    try {
      await updateTeamMember(m.id, { [key]: value });
      setData((d) => ({ ...d, members: d.members.map((x) => (x.id === m.id ? { ...x, [key]: value } : x)) }));
    } catch {
      toast.error("Could not update permissions.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (m) => {
    if (!window.confirm(`Remove ${m.email} from your team? They'll lose access to your chatbots.`)) return;
    setBusyId(m.id);
    try {
      await removeTeamMember(m.id);
      setData((d) => ({ ...d, members: d.members.filter((x) => x.id !== m.id) }));
      toast.success("Member removed.");
    } catch {
      toast.error("Could not remove member.");
    } finally {
      setBusyId(null);
    }
  };

  const card = {
    background: "var(--surface)", border: "1px solid var(--hairline)",
    borderRadius: 14, padding: "20px 22px",
  };

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", padding: "28px 24px", fontFamily: "var(--font-sans, system-ui, sans-serif)", color: "var(--ink-800)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
        <Users size={22} style={{ color: "var(--accent)" }} />
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--ink-900)", margin: 0 }}>Team</h1>
      </div>
      <p style={{ fontSize: 13.5, color: "var(--ink-500)", margin: "0 0 22px" }}>
        Add people to your account and control what they can do with your chatbots.
      </p>

      {data === null ? (
        <div style={{ ...card, color: "var(--ink-500)", fontSize: 13.5 }}>Loading team…</div>
      ) : error ? (
        <div style={{ ...card, color: "var(--red)", fontSize: 13.5 }}>Couldn’t load the team. Please refresh.</div>
      ) : !isOwner ? (
        // ── Member view (read-only) ─────────────────────────────────────────
        <div style={card}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <ShieldCheck size={18} style={{ color: "var(--accent)" }} />
            <span style={{ fontSize: 15, fontWeight: 600, color: "var(--ink-900)" }}>You’re a team member</span>
          </div>
          <p style={{ fontSize: 13.5, color: "var(--ink-600)", margin: "0 0 14px" }}>
            You have access to {data.owner_email ? <strong>{data.owner_email}</strong> : "the account owner"}’s account.
            Your chatbot permissions:
          </p>
          <div style={{ display: "flex", gap: 16 }}>
            {PERMS.map((p) => (
              <span key={p.key} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 500, color: data[p.key] ? "var(--ink-900)" : "var(--ink-400)" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: data[p.key] ? "var(--green, #22c55e)" : "var(--hairline-2)" }} />
                {p.label} chatbots
              </span>
            ))}
          </div>
        </div>
      ) : (
        // ── Owner view ──────────────────────────────────────────────────────
        <>
          <form onSubmit={handleAdd} style={{ ...card, marginBottom: 18 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--ink-900)", marginBottom: 12 }}>Add a team member</div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teammate@company.com"
                required
                style={{ flex: 1, minWidth: 220, fontSize: 14, padding: "9px 12px", borderRadius: 9, border: "1px solid var(--hairline-2)", background: "var(--surface-sunk)", color: "var(--ink-900)", outline: "none" }}
              />
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                {PERMS.map((p) => (
                  <PermToggle key={p.key} label={p.label} checked={newPerms[p.key]} onChange={(v) => setNewPerms((s) => ({ ...s, [p.key]: v }))} />
                ))}
              </div>
              <button
                type="submit"
                disabled={adding}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 600, color: "#fff", background: "var(--accent)", border: "none", borderRadius: 9, padding: "9px 16px", cursor: adding ? "default" : "pointer", opacity: adding ? 0.6 : 1 }}
              >
                {adding ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                Add
              </button>
            </div>
            <p style={{ fontSize: 11.5, color: "var(--ink-400)", margin: "10px 0 0" }}>
              The person must already have a Kylo account. They’ll then see this account’s chatbots, conversations and analytics.
            </p>
          </form>

          <div style={card}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--ink-900)", marginBottom: 4 }}>
              Members{members.length ? ` (${members.length})` : ""}
            </div>
            {members.length === 0 ? (
              <p style={{ fontSize: 13, color: "var(--ink-500)", margin: "12px 0 2px" }}>
                No team members yet. Add someone above to share your account.
              </p>
            ) : (
              <div style={{ marginTop: 8 }}>
                {members.map((m) => (
                  <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 0", borderTop: "1px solid var(--hairline)" }}>
                    <span style={{ width: 38, height: 38, borderRadius: "50%", background: "var(--accent-50)", color: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
                      {initials(m.email, m.full_name)}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {m.full_name && <div style={{ fontSize: 14, fontWeight: 600, color: "var(--ink-900)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.full_name}</div>}
                      <div title={m.email} style={{ fontSize: 12.5, color: "var(--ink-500)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.email}</div>
                    </div>
                    <div style={{ display: "flex", gap: 14, alignItems: "center", flexShrink: 0 }}>
                      {PERMS.map((p) => (
                        <PermToggle key={p.key} label={p.label} checked={!!m[p.key]} disabled={busyId === m.id} onChange={(v) => handleToggle(m, p.key, v)} />
                      ))}
                    </div>
                    <button
                      onClick={() => handleRemove(m)}
                      disabled={busyId === m.id}
                      title="Remove member"
                      style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, fontWeight: 600, color: "var(--red)", background: "transparent", border: "none", cursor: "pointer", padding: "6px 8px" }}
                    >
                      <Trash2 size={15} /> Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
