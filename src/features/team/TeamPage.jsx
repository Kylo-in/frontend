// src/features/team/TeamPage.jsx
//
// Team management — invite teammates and control what they can do.
//
// Wired to the live API (apps.users — /users/team/). The roster, roles, seats
// and permissions all come from the backend; mutations call the service and
// re-sync. Inviting an existing Kylo user adds them immediately; inviting a new
// email creates a pending invite (Epic 2/3) shown in its own section with
// resend/revoke. "Online now" presence is still not modelled.
//
// Roles → default chatbot permissions:
//   Owner   create+edit+delete (locked; billing owner)
//   Admin   create+edit+delete
//   Editor  create+edit            (no delete)
//   Viewer  —                      (read-only)
// A member whose toggles diverge from their role's defaults is flagged "Custom"
// (the backend computes `is_custom`; we mirror the defaults for optimistic UI).

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Users, UserPlus, Plus, Shield, Pencil, Eye, Crown, Lock,
  MoreHorizontal, ChevronDown, Mail, Trash2, X, Send, Loader2,
  CreditCard, Check, Clock, RefreshCw, AlertTriangle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/lib/toast";
import {
  getTeam, addTeamMember, updateTeamMember, removeTeamMember,
  resendInvite, revokeInvite,
} from "@/services/teamService";
import Tooltip, { UpgradeLink } from "@/components/common/Tooltip";

// ── Role catalogue ─────────────────────────────────────────────────────────
const ROLES = ["admin", "editor", "viewer"];     // assignable roles (owner is fixed)

const ROLE_META = {
  owner:  { label: "Owner",  icon: Crown,  color: "#B45309", tint: "rgba(217,119,6,0.14)",
            desc: "Full access plus billing. Can't be changed." },
  admin:  { label: "Admin",  icon: Shield, color: "#2563EB", tint: "rgba(37,99,235,0.14)",
            desc: "Manage chatbots, team and settings. No billing ownership." },
  editor: { label: "Editor", icon: Pencil, color: "#7C3AED", tint: "rgba(124,58,237,0.14)",
            desc: "Build and edit chatbots, handle conversations. Cannot delete bots." },
  viewer: { label: "Viewer", icon: Eye,    color: "#64748B", tint: "rgba(100,116,139,0.16)",
            desc: "Read-only access to analytics and conversations." },
};

const ROLE_DEFAULT_PERMS = {
  admin:  { create: true,  edit: true,  delete: true  },
  editor: { create: true,  edit: true,  delete: false },
  viewer: { create: false, edit: false, delete: false },
};

const PERMS = [
  { key: "create", label: "Create", desc: "Spin up new bots and run the setup wizard." },
  { key: "edit",   label: "Edit",   desc: "Change behaviour, knowledge, appearance and deploy." },
  { key: "delete", label: "Delete", desc: "Permanently remove a chatbot and its data." },
];

// ── Helpers ──────────────────────────────────────────────────────────────
const initials = (name = "", email = "") => {
  const base = (name || email || "?").trim();
  const parts = base.split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : base.slice(0, 2)).toUpperCase();
};

const PALETTE = ["#6366F1", "#3B82F6", "#22C55E", "#8B5CF6", "#EC4899", "#F59E0B", "#14B8A6", "#EF4444"];
const colorFor = (key = "") => {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
};

function relativeTime(iso) {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const s = Math.floor((Date.now() - t) / 1000);
  if (s < 60) return "Just now";
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24); if (d === 1) return "Yesterday"; if (d < 7) return `${d}d ago`;
  const w = Math.floor(d / 7); if (w < 5) return `${w}w ago`;
  return new Date(t).toLocaleDateString();
}

const localCustom = (perms, role) => {
  const d = ROLE_DEFAULT_PERMS[role];
  if (!d) return false;
  return PERMS.some((p) => !!perms[p.key] !== !!d[p.key]);
};

// ── Small UI atoms ─────────────────────────────────────────────────────────
function Avatar({ name, email, color, size = 38 }) {
  return (
    <span style={{
      width: size, height: size, borderRadius: "50%", background: color || colorFor(email || name),
      color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.34, fontWeight: 700, flexShrink: 0,
    }}>
      {initials(name, email)}
    </span>
  );
}

function Switch({ on, disabled, onChange, ariaLabel }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => !disabled && onChange(!on)}
      style={{
        width: 38, height: 22, borderRadius: 999, border: "none", padding: 0,
        background: on ? "var(--accent)" : "var(--hairline-2, #CBD5E1)",
        position: "relative", flexShrink: 0,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1,
        transition: "background 130ms ease",
      }}
    >
      <span style={{
        position: "absolute", top: 2, left: on ? 18 : 2, width: 18, height: 18,
        borderRadius: "50%", background: "#fff", transition: "left 130ms ease",
        boxShadow: "0 1px 2px rgba(0,0,0,0.25)",
      }} />
    </button>
  );
}

function RoleBadge({ role, withChevron, onClick }) {
  const meta = ROLE_META[role] || ROLE_META.viewer;
  const Icon = meta.icon;
  return (
    <button
      type="button" onClick={onClick} disabled={!onClick}
      style={{
        display: "inline-flex", alignItems: "center", gap: 5,
        padding: "3px 9px", borderRadius: 999, border: "none",
        background: meta.tint, color: meta.color,
        fontSize: 12, fontWeight: 700,
        cursor: onClick ? "pointer" : "default",
      }}
    >
      <Icon size={12} strokeWidth={2.5} />
      {meta.label}
      {withChevron && <ChevronDown size={13} strokeWidth={2.5} style={{ opacity: 0.8 }} />}
    </button>
  );
}

function Pill({ children, color = "var(--ink-500)", bg = "var(--surface-sunk)" }) {
  return (
    <span style={{
      fontSize: 10.5, fontWeight: 700, letterSpacing: "0.03em",
      padding: "2px 7px", borderRadius: 999, background: bg, color, textTransform: "uppercase",
    }}>
      {children}
    </span>
  );
}

function usePopover(open, onClose) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const down = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    const key = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open, onClose]);
  return ref;
}

function RoleMenu({ current, onPick, onClose }) {
  const ref = usePopover(true, onClose);
  return (
    <div ref={ref} style={{
      position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 60, width: 230,
      background: "var(--surface)", border: "1px solid var(--hairline)", borderRadius: 12,
      boxShadow: "0 12px 32px rgba(15,23,42,0.16)", overflow: "hidden", padding: 6,
    }}>
      {ROLES.map((r) => {
        const meta = ROLE_META[r]; const Icon = meta.icon; const active = r === current;
        return (
          <button key={r} type="button" onClick={() => onPick(r)}
            style={{
              width: "100%", display: "flex", alignItems: "flex-start", gap: 9, textAlign: "left",
              padding: "8px 9px", borderRadius: 8, border: "none", cursor: "pointer",
              background: active ? "var(--accent-50, rgba(37,99,235,0.10))" : "transparent",
            }}>
            <Icon size={15} strokeWidth={2.25} style={{ color: meta.color, marginTop: 1, flexShrink: 0 }} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 13, fontWeight: 700, color: "var(--ink-900)" }}>{meta.label}</span>
              <span style={{ display: "block", fontSize: 11.5, color: "var(--ink-500)", lineHeight: 1.4 }}>{meta.desc}</span>
            </span>
            {active && <Check size={15} strokeWidth={2.5} style={{ color: "var(--accent)", flexShrink: 0, marginTop: 1 }} />}
          </button>
        );
      })}
    </div>
  );
}

function ActionMenu({ onChangeRole, onMessage, onRemove, onClose }) {
  const ref = usePopover(true, onClose);
  const item = (Icon, label, fn, danger) => (
    <button type="button" onClick={fn} style={{
      width: "100%", display: "flex", alignItems: "center", gap: 9, textAlign: "left",
      padding: "8px 10px", borderRadius: 8, border: "none", cursor: "pointer",
      background: "transparent", fontSize: 13, fontWeight: 500,
      color: danger ? "var(--red, #DC2626)" : "var(--ink-800)",
    }}>
      <Icon size={15} strokeWidth={2.25} /> {label}
    </button>
  );
  return (
    <div ref={ref} style={{
      position: "absolute", top: "calc(100% + 6px)", right: 0, zIndex: 60, width: 196,
      background: "var(--surface)", border: "1px solid var(--hairline)", borderRadius: 12,
      boxShadow: "0 12px 32px rgba(15,23,42,0.16)", overflow: "hidden", padding: 6,
    }}>
      {item(Shield, "Change role", onChangeRole)}
      {item(Mail, "Send message", onMessage)}
      <div style={{ height: 1, background: "var(--hairline)", margin: "5px 4px" }} />
      {item(Trash2, "Remove from team", onRemove, true)}
    </div>
  );
}

function PermCells({ perms, locked, onToggle }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", alignItems: "center" }}>
      {PERMS.map((p) => (
        <div key={p.key} style={{ display: "flex", justifyContent: "center" }}>
          <Switch on={!!perms[p.key]} disabled={locked} ariaLabel={`${p.label} chatbots`}
            onChange={(v) => onToggle(p.key, v)} />
        </div>
      ))}
    </div>
  );
}

// ── Member row ───────────────────────────────────────────────────────────────
const GRID = "minmax(200px,1fr) 172px 168px 132px 36px";

function MemberRow({ m, canManage, busy, onTogglePerm, onChangeRole, onRemove, onMessage }) {
  const [roleOpen, setRoleOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isOwner = m.locked || m.role === "owner";
  const editable = canManage && !isOwner && !busy;

  return (
    <div style={{
      display: "grid", gridTemplateColumns: GRID, alignItems: "center", gap: 8,
      padding: "14px 4px", borderTop: "1px solid var(--hairline)",
      opacity: busy ? 0.6 : 1,
    }}>
      {/* MEMBER */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
        <Avatar name={m.name} email={m.email} />
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <span style={{ fontSize: 14, fontWeight: 600, color: "var(--ink-900)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name || m.email}</span>
            {m.is_you && <Pill>You</Pill>}
          </div>
          <div title={m.email} style={{ fontSize: 12.5, color: "var(--ink-500)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.email}</div>
        </div>
      </div>

      {/* ROLE */}
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 7 }}>
        {isOwner ? (
          <>
            <RoleBadge role="owner" />
            <Lock size={12} strokeWidth={2.25} style={{ color: "var(--ink-400)" }} />
          </>
        ) : (
          <>
            <RoleBadge role={m.role} withChevron={editable} onClick={editable ? () => setRoleOpen((v) => !v) : undefined} />
            {m.is_custom && <Pill bg="var(--surface-sunk)">Custom</Pill>}
            {roleOpen && (
              <RoleMenu current={m.role} onClose={() => setRoleOpen(false)}
                onPick={(r) => { setRoleOpen(false); if (r !== m.role) onChangeRole(m, r); }} />
            )}
          </>
        )}
      </div>

      {/* CHATBOT PERMISSIONS */}
      <PermCells perms={m.perms} locked={!editable}
        onToggle={(key, v) => onTogglePerm(m, key, v)} />

      {/* LAST ACTIVE */}
      <div style={{ fontSize: 12.5, color: "var(--ink-500)" }}>{relativeTime(m.last_active)}</div>

      {/* ⋯ */}
      <div style={{ position: "relative", display: "flex", justifyContent: "flex-end" }}>
        {canManage && !isOwner && (
          <button type="button" aria-label="Member actions" disabled={busy} onClick={() => setMenuOpen((v) => !v)}
            style={{ border: "none", background: "transparent", cursor: busy ? "default" : "pointer", color: "var(--ink-500)", padding: 4, borderRadius: 6, display: "inline-flex" }}>
            <MoreHorizontal size={18} />
          </button>
        )}
        {menuOpen && (
          <ActionMenu
            onClose={() => setMenuOpen(false)}
            onChangeRole={() => { setMenuOpen(false); setRoleOpen(true); }}
            onMessage={() => { setMenuOpen(false); onMessage(m); }}
            onRemove={() => { setMenuOpen(false); onRemove(m); }}
          />
        )}
      </div>
    </div>
  );
}

// ── Pending invite row ───────────────────────────────────────────────────────
const PENDING_GRID = "minmax(200px,1fr) 172px 168px 132px 36px";

function PendingRow({ inv, canManage, busy, onResend, onRevoke }) {
  const expired = inv.status === "expired";
  const meta = ROLE_META[inv.role] || ROLE_META.viewer;
  return (
    <div style={{
      display: "grid", gridTemplateColumns: PENDING_GRID, alignItems: "center", gap: 8,
      padding: "14px 4px", borderTop: "1px solid var(--hairline)", opacity: busy ? 0.6 : 1,
    }}>
      {/* INVITEE */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
        <span style={{
          width: 38, height: 38, borderRadius: "50%", flexShrink: 0,
          background: "var(--surface-sunk)", color: "var(--ink-400)",
          display: "flex", alignItems: "center", justifyContent: "center",
          border: "1px dashed var(--hairline-2,#CBD5E1)",
        }}>
          <Mail size={16} />
        </span>
        <div style={{ minWidth: 0 }}>
          <div title={inv.email} style={{ fontSize: 14, fontWeight: 600, color: "var(--ink-900)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{inv.email}</div>
          <div style={{ fontSize: 12.5, color: "var(--ink-500)" }}>Invitation sent</div>
        </div>
      </div>

      {/* ROLE */}
      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
        <RoleBadge role={inv.role} />
        {inv.is_custom && <Pill bg="var(--surface-sunk)">Custom</Pill>}
      </div>

      {/* STATUS */}
      <div>
        {expired ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 700, color: "var(--red,#DC2626)", background: "rgba(220,38,38,0.10)", padding: "3px 9px", borderRadius: 999 }}>
            <AlertTriangle size={12} strokeWidth={2.5} /> Expired
          </span>
        ) : (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 700, color: "#B45309", background: "rgba(217,119,6,0.14)", padding: "3px 9px", borderRadius: 999 }}>
            <Clock size={12} strokeWidth={2.5} /> Pending
          </span>
        )}
      </div>

      {/* ACTIONS */}
      <div style={{ gridColumn: "4 / 6", display: "flex", justifyContent: "flex-end", gap: 8 }}>
        {canManage && (
          <>
            <button type="button" disabled={busy} onClick={() => onResend(inv)}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--ink-800)", background: "var(--surface)", border: "1px solid var(--hairline-2,#E2E8F0)", borderRadius: 8, padding: "6px 11px", cursor: busy ? "default" : "pointer" }}>
              {busy ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} {expired ? "Resend" : "Resend"}
            </button>
            <button type="button" disabled={busy} onClick={() => onRevoke(inv)} aria-label="Revoke invite"
              style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--red,#DC2626)", background: "var(--surface)", border: "1px solid var(--hairline-2,#E2E8F0)", borderRadius: 8, padding: "6px 11px", cursor: busy ? "default" : "pointer" }}>
              <X size={13} /> Revoke
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ── Invite drawer (slide-over) ───────────────────────────────────────────────
function InviteDrawer({ open, busy, onClose, onSend, seatsLeft }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("editor");
  const [perms, setPerms] = useState({ ...ROLE_DEFAULT_PERMS.editor });

  useEffect(() => {
    if (open) { setEmail(""); setRole("editor"); setPerms({ ...ROLE_DEFAULT_PERMS.editor }); }
  }, [open]);

  const pickRole = (r) => { setRole(r); setPerms({ ...ROLE_DEFAULT_PERMS[r] }); };
  const noSeats = seatsLeft <= 0;

  const send = () => {
    const addr = email.trim().toLowerCase();
    if (!addr || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(addr)) { toast.error("Enter a valid email address."); return; }
    onSend({ email: addr, role, perms: { ...perms } });
  };

  if (!open) return null;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200 }}>
      <div onClick={busy ? undefined : onClose} style={{ position: "absolute", inset: 0, background: "rgba(15,23,42,0.45)" }} />
      <div style={{
        position: "absolute", top: 0, right: 0, height: "100%", width: "min(460px, 100%)",
        background: "var(--surface)", boxShadow: "-12px 0 40px rgba(15,23,42,0.22)",
        display: "flex", flexDirection: "column",
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "18px 22px", borderBottom: "1px solid var(--hairline)" }}>
          <span style={{ width: 34, height: 34, borderRadius: 9, background: "var(--accent-50, rgba(37,99,235,0.12))", color: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <UserPlus size={17} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15.5, fontWeight: 700, color: "var(--ink-900)" }}>Invite a teammate</div>
            <div style={{ fontSize: 12.5, color: "var(--ink-500)" }}>They'll get the access you set below.</div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--ink-500)", padding: 2 }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "20px 22px" }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--ink-800)", marginBottom: 7 }}>Email address</label>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", borderRadius: 10, border: "1px solid var(--hairline-2, #E2E8F0)", background: "var(--surface)" }}>
            <Mail size={15} style={{ color: "var(--ink-400)", flexShrink: 0 }} />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.in" type="email"
              style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontSize: 13.5, color: "var(--ink-900)" }} />
          </div>
          <div style={{ fontSize: 11.5, color: "var(--ink-400)", marginTop: 6 }}>
            If they already use Kylo they're added right away; otherwise we'll email them an invite to join.
          </div>

          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-800)", margin: "20px 0 8px" }}>Role</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {ROLES.map((r) => {
              const meta = ROLE_META[r]; const Icon = meta.icon; const active = r === role;
              return (
                <button key={r} type="button" onClick={() => pickRole(r)}
                  style={{
                    display: "flex", alignItems: "center", gap: 11, textAlign: "left",
                    padding: "12px 14px", borderRadius: 12, cursor: "pointer",
                    border: `1.5px solid ${active ? "var(--accent)" : "var(--hairline-2, #E2E8F0)"}`,
                    background: active ? "var(--accent-50, rgba(37,99,235,0.07))" : "var(--surface)",
                  }}>
                  <Icon size={17} strokeWidth={2.25} style={{ color: meta.color, flexShrink: 0 }} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)" }}>{meta.label}</span>
                    <span style={{ display: "block", fontSize: 12, color: "var(--ink-500)", lineHeight: 1.45 }}>{meta.desc}</span>
                  </span>
                  <span style={{
                    width: 18, height: 18, borderRadius: "50%", flexShrink: 0,
                    border: `2px solid ${active ? "var(--accent)" : "var(--hairline-2,#CBD5E1)"}`,
                    background: active ? "var(--accent)" : "transparent",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    {active && <Check size={11} strokeWidth={3} color="#fff" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-800)", margin: "20px 0 3px" }}>Chatbot permissions</div>
          <div style={{ fontSize: 12, color: "var(--ink-500)", marginBottom: 10 }}>Start from the role default, then fine-tune.</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {PERMS.map((p, i) => (
              <div key={p.key} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderTop: i === 0 ? "none" : "1px solid var(--hairline)" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--ink-900)" }}>{p.label} chatbots</div>
                  <div style={{ fontSize: 12, color: "var(--ink-500)" }}>{p.desc}</div>
                </div>
                <Switch on={!!perms[p.key]} ariaLabel={p.label} onChange={(v) => setPerms((s) => ({ ...s, [p.key]: v }))} />
              </div>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 14, fontSize: 11.5, color: "var(--ink-500)" }}>
            <span style={{ width: 14, height: 14, borderRadius: "50%", border: "1px solid var(--ink-400)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 9, flexShrink: 0 }}>i</span>
            Conversations and analytics access are included with every role.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "14px 22px", borderTop: "1px solid var(--hairline)" }}>
          <span style={{ fontSize: 11.5, color: noSeats ? "var(--red,#DC2626)" : "var(--ink-500)" }}>
            {seatsLeft === Infinity ? "Unlimited seats" : noSeats ? "No seats left — upgrade to invite more" : `${seatsLeft} seat${seatsLeft === 1 ? "" : "s"} left`}
          </span>
          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" onClick={onClose} disabled={busy} style={{ fontSize: 13.5, fontWeight: 600, color: "var(--ink-800)", background: "var(--surface)", border: "1px solid var(--hairline-2,#E2E8F0)", borderRadius: 9, padding: "9px 16px", cursor: busy ? "default" : "pointer", opacity: busy ? 0.6 : 1 }}>Cancel</button>
            <button type="button" onClick={send} disabled={noSeats || busy}
              style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13.5, fontWeight: 600, color: "#fff", background: "var(--accent)", border: "none", borderRadius: 9, padding: "9px 18px", cursor: (noSeats || busy) ? "not-allowed" : "pointer", opacity: (noSeats || busy) ? 0.5 : 1 }}>
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Send invite
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Remove confirmation modal ────────────────────────────────────────────────
function RemoveModal({ member, busy, onCancel, onConfirm }) {
  if (!member) return null;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 210, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div onClick={busy ? undefined : onCancel} style={{ position: "absolute", inset: 0, background: "rgba(15,23,42,0.5)" }} />
      <div style={{ position: "relative", width: "min(420px,92%)", background: "var(--surface)", borderRadius: 16, padding: 24, boxShadow: "0 24px 60px rgba(15,23,42,0.3)" }}>
        <span style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(220,38,38,0.12)", color: "var(--red,#DC2626)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
          <Trash2 size={20} />
        </span>
        <div style={{ fontSize: 17, fontWeight: 700, color: "var(--ink-900)", marginBottom: 8 }}>Remove {member.name || member.email}?</div>
        <p style={{ fontSize: 13.5, color: "var(--ink-600)", lineHeight: 1.55, margin: "0 0 20px" }}>
          They'll immediately lose access to this workspace and any chatbots they manage.
          Conversations they handled stay in your history. This frees up one seat.
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button type="button" onClick={onCancel} disabled={busy} style={{ fontSize: 13.5, fontWeight: 600, color: "var(--ink-800)", background: "var(--surface)", border: "1px solid var(--hairline-2,#E2E8F0)", borderRadius: 9, padding: "9px 16px", cursor: busy ? "default" : "pointer", opacity: busy ? 0.6 : 1 }}>Cancel</button>
          <button type="button" onClick={onConfirm} disabled={busy} style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13.5, fontWeight: 600, color: "#fff", background: "var(--red,#DC2626)", border: "none", borderRadius: 9, padding: "9px 16px", cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.6 : 1 }}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Remove member
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Empty state (only the owner so far) ──────────────────────────────────────
function EmptyState({ onInvite, planName, seatLimit, noSeats, seatTip }) {
  const seatLine = seatLimit === -1 ? "unlimited seats" : `${seatLimit} seat${seatLimit === 1 ? "" : "s"}`;
  return (
    <>
      <div style={{
        border: "1px solid var(--hairline)", borderRadius: 16, background: "var(--surface)",
        padding: "56px 24px", textAlign: "center", position: "relative", overflow: "hidden",
      }}>
        {[300, 210, 130].map((d) => (
          <span key={d} style={{ position: "absolute", top: "44%", left: "50%", transform: "translate(-50%,-50%)", width: d, height: d, borderRadius: "50%", border: "1px solid var(--hairline)", opacity: 0.5, pointerEvents: "none" }} />
        ))}
        <span style={{ position: "relative", display: "inline-flex", width: 56, height: 56, borderRadius: 14, background: "var(--accent-50, rgba(37,99,235,0.12))", color: "var(--accent)", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
          <Users size={26} />
        </span>
        <div style={{ position: "relative", fontSize: 20, fontWeight: 700, color: "var(--ink-900)", marginBottom: 8 }}>It's just you right now</div>
        <p style={{ position: "relative", fontSize: 13.5, color: "var(--ink-500)", maxWidth: 440, margin: "0 auto 20px", lineHeight: 1.55 }}>
          Invite teammates to help build chatbots and handle conversations. Give each person exactly the access they need — from full admin to view-only.
        </p>
        <span style={{ position: "relative", display: "inline-flex" }}>
          <Tooltip content={noSeats ? seatTip : null} align="left">
            <button type="button" onClick={onInvite} disabled={noSeats} style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600, color: "#fff", background: "var(--accent)", border: "none", borderRadius: 10, padding: "11px 20px", cursor: noSeats ? "not-allowed" : "pointer", opacity: noSeats ? 0.5 : 1 }}>
              <Plus size={16} /> Invite a teammate
            </button>
          </Tooltip>
        </span>
        <div style={{ position: "relative", fontSize: 12, color: "var(--ink-400)", marginTop: 14 }}>
          Your {planName || "current"} plan includes {seatLine}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginTop: 18 }}>
        {ROLES.map((r) => {
          const meta = ROLE_META[r]; const Icon = meta.icon;
          return (
            <div key={r} style={{ border: "1px solid var(--hairline)", borderRadius: 14, background: "var(--surface)", padding: 18 }}>
              <span style={{ display: "inline-flex", width: 34, height: 34, borderRadius: 9, background: meta.tint, color: meta.color, alignItems: "center", justifyContent: "center", marginBottom: 11 }}>
                <Icon size={17} />
              </span>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--ink-900)", marginBottom: 5 }}>{meta.label}</div>
              <div style={{ fontSize: 12.5, color: "var(--ink-500)", lineHeight: 1.5 }}>{meta.desc}</div>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function TeamPage() {
  const navigate = useNavigate();
  const [data, setData]   = useState(null);    // null = loading
  const [loadErr, setLoadErr] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const load = useCallback(async () => {
    try { setData(await getTeam()); setLoadErr(false); }
    catch { setLoadErr(true); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const members   = data?.members || [];
  const pending   = data?.pending || [];
  const seats     = data?.seats || { used: 0, limit: 0 };
  const canManage = !!data?.can_manage;
  const planName  = data?.plan_name;
  const seatsLeft = seats.limit === -1 ? Infinity : Math.max(0, seats.limit - seats.used);
  const noSeats   = seatsLeft !== Infinity && seatsLeft <= 0;
  const hasTeam   = members.length > 1 || pending.length > 0;

  // Shown on hover over a disabled Invite action when seats are full.
  const seatTip = (
    <>
      You've reached your plan's limit.{" "}
      <UpgradeLink onClick={() => navigate("/profile?tab=subscription")} /> to invite more members.
    </>
  );

  const patchMember = (id, patch) =>
    setData((d) => ({ ...d, members: d.members.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));

  const togglePerm = useCallback(async (m, key, v) => {
    setBusyId(m.id);
    const snapshot = data;
    const nextPerms = { ...m.perms, [key]: v };
    patchMember(m.id, { perms: nextPerms, is_custom: localCustom(nextPerms, m.role) });
    try { await updateTeamMember(m.id, { [`can_${key}`]: v }); await load(); }
    catch (e) { toast.error(e?.response?.data?.detail || "Couldn't update permissions."); setData(snapshot); }
    finally { setBusyId(null); }
  }, [data, load]);

  const changeRole = useCallback(async (m, role) => {
    setBusyId(m.id);
    const snapshot = data;
    patchMember(m.id, { role, perms: { ...ROLE_DEFAULT_PERMS[role] }, is_custom: false });
    try { await updateTeamMember(m.id, { role }); await load(); toast.success(`${m.name || m.email} is now ${ROLE_META[role].label}.`); }
    catch (e) { toast.error(e?.response?.data?.detail || "Couldn't change role."); setData(snapshot); }
    finally { setBusyId(null); }
  }, [data, load]);

  const confirmRemove = useCallback(async () => {
    const t = removeTarget; if (!t) return;
    setRemoveBusy(true);
    try { await removeTeamMember(t.id); toast.success(`${t.name || t.email} removed from the team.`); setRemoveTarget(null); await load(); }
    catch (e) { toast.error(e?.response?.data?.detail || "Couldn't remove member."); }
    finally { setRemoveBusy(false); }
  }, [removeTarget, load]);

  const sendInvite = useCallback(async ({ email, role, perms }) => {
    setInviteBusy(true);
    try {
      const res = await addTeamMember({ email, role, can_create: perms.create, can_edit: perms.edit, can_delete: perms.delete });
      // New email → pending invite; existing user → added immediately.
      if (res?.pending) toast.success(`Invitation sent to ${email}.`);
      else toast.success(`${email} added to the team.`);
      setInviteOpen(false);
      await load();
    } catch (e) {
      const data = e?.response?.data || {};
      // Duplicate-pending protection (Epic 2.4): resend instead of duplicating.
      if (data.code === "already_invited" && data.invite_id) {
        try {
          await resendInvite(data.invite_id);
          toast.success(`${email} already had an invite — we resent it.`);
          setInviteOpen(false);
          await load();
        } catch {
          toast.error("There's already a pending invite for that email.");
        }
      } else {
        toast.error(data.detail || "Couldn't invite that teammate.");
      }
    } finally { setInviteBusy(false); }
  }, [load]);

  const onResend = useCallback(async (inv) => {
    setBusyId(inv.id);
    try { await resendInvite(inv.id); toast.success(`Invitation resent to ${inv.email}.`); await load(); }
    catch (e) { toast.error(e?.response?.data?.detail || "Couldn't resend the invite."); }
    finally { setBusyId(null); }
  }, [load]);

  const onRevoke = useCallback(async (inv) => {
    setBusyId(inv.id);
    try { await revokeInvite(inv.id); toast.success(`Invitation to ${inv.email} revoked.`); await load(); }
    catch (e) { toast.error(e?.response?.data?.detail || "Couldn't revoke the invite."); }
    finally { setBusyId(null); }
  }, [load]);

  const card = { background: "var(--surface)", border: "1px solid var(--hairline)", borderRadius: 16 };

  // ── Loading / error ──
  let body;
  if (data === null && !loadErr) {
    body = <div style={{ ...card, padding: "28px 22px", color: "var(--ink-500)", fontSize: 13.5 }}>Loading team…</div>;
  } else if (loadErr) {
    body = (
      <div style={{ ...card, padding: "28px 22px", color: "var(--red,#DC2626)", fontSize: 13.5, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <span>Couldn't load the team.</span>
        <button type="button" onClick={load} style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-800)", background: "var(--surface)", border: "1px solid var(--hairline-2,#E2E8F0)", borderRadius: 8, padding: "7px 14px", cursor: "pointer" }}>Retry</button>
      </div>
    );
  } else if (!hasTeam) {
    body = <EmptyState onInvite={() => canManage && !noSeats && setInviteOpen(true)} planName={planName} seatLimit={seats.limit} noSeats={noSeats} seatTip={seatTip} />;
  } else {
    body = (
      <>
        {/* Seat usage */}
        <div style={{ ...card, padding: "16px 20px", display: "flex", alignItems: "center", gap: 16, marginBottom: 18 }}>
          <span style={{ width: 40, height: 40, borderRadius: 10, background: "var(--surface-sunk)", color: "var(--ink-600)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Users size={19} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: "var(--ink-900)" }}>
                {seats.limit === -1 ? `${seats.used} seats used` : `${seats.used} of ${seats.limit} seats used`}
              </span>
              <span style={{ fontSize: 12.5, color: "var(--ink-500)" }}>
                {seats.limit === -1 ? "Unlimited" : `${seatsLeft} seat${seatsLeft === 1 ? "" : "s"} remaining`}{planName ? ` · ${planName} plan` : ""}
              </span>
            </div>
            {seats.limit !== -1 && (
              <div style={{ marginTop: 8, height: 7, borderRadius: 999, background: "var(--surface-sunk)", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.min(100, (seats.used / Math.max(1, seats.limit)) * 100)}%`, background: "var(--accent)", borderRadius: 999, transition: "width 200ms" }} />
              </div>
            )}
          </div>
          {canManage && (
            <button type="button" onClick={() => navigate("/profile?tab=subscription")} style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 600, color: "var(--ink-800)", background: "var(--surface)", border: "1px solid var(--hairline-2,#E2E8F0)", borderRadius: 9, padding: "8px 14px", cursor: "pointer", flexShrink: 0 }}>
              <CreditCard size={15} /> Manage plan
            </button>
          )}
        </div>

        {/* Members */}
        <div style={{ ...card, padding: "18px 20px 8px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <span style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)" }}>Members</span>
              <Pill>{members.length}</Pill>
            </div>
            {canManage && (
              <Tooltip content={noSeats ? seatTip : null}>
                <button type="button" disabled={noSeats} onClick={() => setInviteOpen(true)} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "var(--ink-800)", background: "var(--surface)", border: "1px solid var(--hairline-2,#E2E8F0)", borderRadius: 8, padding: "7px 12px", cursor: noSeats ? "not-allowed" : "pointer", opacity: noSeats ? 0.5 : 1 }}>
                  <Plus size={14} /> Invite
                </button>
              </Tooltip>
            )}
          </div>

          {/* column header */}
          <div style={{ display: "grid", gridTemplateColumns: GRID, gap: 8, alignItems: "end", padding: "8px 4px 4px" }}>
            <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.05em", color: "var(--ink-400)" }}>MEMBER</span>
            <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.05em", color: "var(--ink-400)" }}>ROLE</span>
            <div>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.05em", color: "var(--ink-400)", textAlign: "center", marginBottom: 4 }}>CHATBOT PERMISSIONS</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)" }}>
                {PERMS.map((p) => <span key={p.key} style={{ fontSize: 10.5, fontWeight: 600, color: "var(--ink-400)", textAlign: "center" }}>{p.label}</span>)}
              </div>
            </div>
            <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.05em", color: "var(--ink-400)" }}>LAST ACTIVE</span>
            <span />
          </div>

          {members.map((m) => (
            <MemberRow key={m.id} m={m} canManage={canManage} busy={busyId === m.id}
              onTogglePerm={togglePerm}
              onChangeRole={changeRole}
              onRemove={setRemoveTarget}
              onMessage={(x) => toast(`Messaging ${x.name || x.email}…`)}
            />
          ))}
        </div>

        {/* Pending invitations */}
        {pending.length > 0 && (
          <div style={{ ...card, padding: "18px 20px 8px", marginTop: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)" }}>Pending invitations</span>
              <Pill>{pending.length}</Pill>
            </div>
            <div style={{ fontSize: 12.5, color: "var(--ink-500)", marginBottom: 6 }}>
              These people have been invited but haven't joined yet. Each holds a seat until they accept or you revoke it.
            </div>
            {pending.map((inv) => (
              <PendingRow key={inv.id} inv={inv} canManage={canManage} busy={busyId === inv.id}
                onResend={onResend} onRevoke={onRevoke} />
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <div style={{ height: "100%", overflowY: "auto", background: "var(--bg)", color: "var(--ink-800)", fontFamily: "var(--font-sans, system-ui, sans-serif)" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 28px 48px" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 20 }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, color: "var(--ink-900)", margin: 0 }}>Team</h1>
            <p style={{ fontSize: 13.5, color: "var(--ink-500)", margin: "4px 0 0" }}>Invite teammates and control what they can do</p>
          </div>
          {hasTeam && canManage && (
            <Tooltip content={noSeats ? seatTip : null}>
              <button type="button" disabled={noSeats} onClick={() => setInviteOpen(true)} style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600, color: "#fff", background: "var(--accent)", border: "none", borderRadius: 10, padding: "10px 18px", cursor: noSeats ? "not-allowed" : "pointer", opacity: noSeats ? 0.5 : 1, flexShrink: 0 }}>
                <Plus size={16} /> Invite member
              </button>
            </Tooltip>
          )}
        </div>

        {body}
      </div>

      <InviteDrawer open={inviteOpen} busy={inviteBusy} onClose={() => !inviteBusy && setInviteOpen(false)} onSend={sendInvite} seatsLeft={seatsLeft} />
      <RemoveModal member={removeTarget} busy={removeBusy} onCancel={() => !removeBusy && setRemoveTarget(null)} onConfirm={confirmRemove} />
    </div>
  );
}
