// src/features/profile/sections/SecuritySection.jsx
import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  Smartphone, Monitor, KeyRound, ShieldCheck, ShieldOff, LogOut, X,
} from "lucide-react";
import kyloAPI from "@/services/apiClient";
import { useAuth } from "@/context/AuthContext";
import { toast } from "@/lib/toast";
import { confirm } from "@/lib/confirm";
import ContentSection from "../components/ContentSection";

// ─── Tiny reusable input ────────────────────────────────────────────────────
function PasswordInput({ label, name, value, onChange, disabled, autoComplete }) {
  return (
    <div>
      <label className="block text-[11px] font-semibold text-[var(--ink-400)] uppercase tracking-widest mb-1.5">
        {label}
      </label>
      <input
        type="password"
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
        autoComplete={autoComplete}
        className="w-full text-sm text-[var(--ink-900)] bg-[var(--surface-sunk)] border border-[var(--hairline)] rounded-xl px-4 py-2.5
          focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40 focus:border-[var(--accent)]
          disabled:opacity-60 transition"
      />
    </div>
  );
}

// ─── Themed toggle ──────────────────────────────────────────────────────────
function Toggle({ checked, onChange, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex shrink-0 h-6 w-11 items-center rounded-full transition-colors duration-200
        ${checked ? "bg-[var(--accent)]" : "bg-[var(--hairline-2)]"}
        ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200
          ${checked ? "translate-x-[22px]" : "translate-x-0.5"}`}
      />
    </button>
  );
}

// ─── Relative time formatter ────────────────────────────────────────────────
function formatRelative(iso) {
  if (!iso) return "Recently";
  const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 60)   return "Just now";
  const min = Math.floor(sec / 60);
  if (min < 60)   return `${min} minute${min === 1 ? "" : "s"} ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24)    return `${hr} hour${hr === 1 ? "" : "s"} ago`;
  const day = Math.floor(hr / 24);
  if (day < 30)   return day === 1 ? "Yesterday" : `${day} days ago`;
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const d = new Date(iso);
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

// ─── Detect current device from userAgent ───────────────────────────────────
function detectCurrentDevice() {
  if (typeof navigator === "undefined") return { name: "This browser", icon: Monitor };
  const ua = navigator.userAgent;

  let browser = "Browser";
  if (/Edg\//.test(ua))             browser = "Edge";
  else if (/Chrome\//.test(ua))     browser = "Chrome";
  else if (/Firefox\//.test(ua))    browser = "Firefox";
  else if (/Safari\//.test(ua))     browser = "Safari";

  let os = "device";
  if (/Mac OS X/.test(ua))          os = "macOS";
  else if (/Windows/.test(ua))      os = "Windows";
  else if (/Android/.test(ua))      os = "Android";
  else if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
  else if (/Linux/.test(ua))        os = "Linux";

  const isMobile = /Android|iPhone|iPad|iPod/.test(ua);
  return {
    name:    `${browser} on ${os}`,
    icon:    isMobile ? Smartphone : Monitor,
  };
}

// ─── Password Change Form (preserved logic, restyled) ───────────────────────
function ChangePasswordForm({ onSuccess, onCancel }) {
  const EMPTY = { current_password: "", new_password: "", confirm_password: "" };
  const [form, setForm]     = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: "" }));
  };

  const validate = () => {
    const errs = {};
    if (!form.current_password) errs.current_password = "Required.";
    if (!form.new_password)     errs.new_password     = "Required.";
    if (form.new_password.length > 0 && form.new_password.length < 8)
      errs.new_password = "Minimum 8 characters.";
    if (form.new_password && form.new_password === form.current_password)
      errs.new_password = "New password must differ from current.";
    if (!form.confirm_password)
      errs.confirm_password = "Required.";
    if (form.new_password && form.confirm_password && form.new_password !== form.confirm_password)
      errs.confirm_password = "Passwords do not match.";
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSaving(true);
    setErrors({});
    try {
      await kyloAPI.post("/users/me/change-password/", {
        current_password: form.current_password,
        new_password:     form.new_password,
      });
      setForm(EMPTY);
      if (onSuccess) onSuccess();
    } catch (err) {
      const httpStatus = err?.response?.status;
      const data       = err?.response?.data;

      if (httpStatus === 429) {
        const detail = data?.detail || "";
        const match  = detail.match(/([0-9]+)\s*second/);
        let wait     = "a while";
        if (match) {
          const secs = parseInt(match[1], 10);
          if (secs < 60)        wait = secs + (secs === 1 ? " second" : " seconds");
          else if (secs < 3600) { const m = Math.ceil(secs / 60);  wait = m + (m === 1 ? " minute" : " minutes"); }
          else                  { const h = Math.ceil(secs / 3600); wait = h + (h === 1 ? " hour"   : " hours");   }
        }
        setErrors({ form: "Too many attempts. Please wait " + wait + " before trying again." });
        return;
      }

      if (data && typeof data === "object" && !data.detail) {
        const mapped = {};
        Object.entries(data).forEach(([k, v]) => {
          mapped[k] = Array.isArray(v) ? v.join(" ") : v;
        });
        setErrors(mapped);
      } else {
        setErrors({ form: data?.detail || "Something went wrong. Please try again." });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-2 pb-4">
      <PasswordInput
        label="Current password"
        name="current_password"
        value={form.current_password}
        onChange={handleChange}
        disabled={saving}
        autoComplete="current-password"
      />
      {errors.current_password && (
        <p className="text-xs text-[var(--red)] -mt-2">{errors.current_password}</p>
      )}

      <PasswordInput
        label="New password"
        name="new_password"
        value={form.new_password}
        onChange={handleChange}
        disabled={saving}
        autoComplete="new-password"
      />
      {errors.new_password && (
        <p className="text-xs text-[var(--red)] -mt-2">{errors.new_password}</p>
      )}

      <PasswordInput
        label="Confirm new password"
        name="confirm_password"
        value={form.confirm_password}
        onChange={handleChange}
        disabled={saving}
        autoComplete="new-password"
      />
      {errors.confirm_password && (
        <p className="text-xs text-[var(--red)] -mt-2">{errors.confirm_password}</p>
      )}

      {errors.form && (
        <div className="flex items-start gap-2.5 bg-[var(--red-50)] border border-[var(--red)]/20 px-4 py-3 rounded-xl">
          <span className="text-[var(--red)] flex-shrink-0">&#9888;</span>
          <p className="text-xs text-[var(--red)] leading-relaxed">{errors.form}</p>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-4 py-2 text-sm font-semibold text-[var(--ink-700)] bg-[var(--surface)] border border-[var(--hairline-2)] rounded-lg hover:bg-[var(--surface-sunk)] transition"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 bg-[var(--accent)] text-white text-sm font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
        >
          {saving ? "Updating…" : "Update password"}
        </button>
      </div>
    </form>
  );
}

// ─── 2FA Row (preserved logic) ──────────────────────────────────────────────
function TwoFARow({ user, updateUser }) {
  const enabled  = !!user?.two_fa_enabled;

  const [showConfirm, setShowConfirm] = useState(false);
  const [password, setPassword]       = useState("");
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState("");

  const openConfirm  = () => { setPassword(""); setError(""); setShowConfirm(true); };
  const closeConfirm = () => setShowConfirm(false);

  const handleToggle = async () => {
    setSaving(true);
    setError("");
    try {
      await kyloAPI.post(enabled ? "/users/me/2fa/disable/" : "/users/me/2fa/enable/", {
        current_password: password,
      });
      updateUser({ two_fa_enabled: !enabled });
      setShowConfirm(false);
      setPassword("");
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to update 2FA. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-3 py-4">
        <span className="w-9 h-9 rounded-lg bg-[var(--surface-sunk)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-500)] shrink-0">
          <Smartphone className="w-4 h-4" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-semibold text-[var(--ink-900)]">
            Authenticator app
          </p>
          <p className="text-[12.5px] text-[var(--ink-500)] mt-0.5">
            Use an app like Google Authenticator
          </p>
        </div>
        <Toggle checked={enabled} onChange={openConfirm} disabled={saving} />
      </div>

      {showConfirm && (
        <div className="mb-4 bg-[var(--surface-sunk)] border border-[var(--hairline)] rounded-xl p-4 space-y-3">
          <p className="text-xs text-[var(--ink-700)] font-medium">
            {enabled ? "Confirm you want to disable 2FA." : "Confirm you want to enable 2FA."}
          </p>

          <div>
            <label className="block text-[11px] font-semibold text-[var(--ink-400)] uppercase tracking-widest mb-1.5">
              Current password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(""); }}
              disabled={saving}
              placeholder="Enter your password to confirm"
              autoComplete="current-password"
              className="w-full text-sm bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink-900)] rounded-xl px-4 py-2.5
                focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40 focus:border-[var(--accent)]
                disabled:opacity-50 transition"
            />
          </div>

          {error && <p className="text-xs text-[var(--red)]">{error}</p>}

          <div className="flex gap-2 justify-end">
            <button
              onClick={closeConfirm}
              disabled={saving}
              className="px-4 py-1.5 text-xs font-semibold text-[var(--ink-700)] bg-[var(--surface)] border border-[var(--hairline-2)] rounded-lg hover:bg-[var(--surface-sunk)] transition"
            >
              Cancel
            </button>
            <button
              onClick={handleToggle}
              disabled={saving || !password}
              className={`px-4 py-1.5 text-xs font-semibold text-white rounded-lg transition
                disabled:opacity-50 disabled:cursor-not-allowed
                ${enabled ? "bg-[var(--red)] hover:opacity-90" : "bg-[var(--accent)] hover:opacity-90"}`}
            >
              {saving ? "Saving…" : enabled ? "Yes, disable" : "Yes, enable"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Active Sessions ────────────────────────────────────────────────────────
function iconForDevice(device) {
  return /iOS|iPhone|iPad|Android/i.test(device || "") ? Smartphone : Monitor;
}

function ActiveSessionsCard() {
  const { logout } = useAuth();
  const fallback = useMemo(detectCurrentDevice, []);

  const [sessions, setSessions] = useState(null); // null = loading
  const [error, setError]       = useState(false);
  const [busyId, setBusyId]     = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await kyloAPI.get("/users/me/sessions/");
      setSessions(res.data?.sessions || []);
      setError(false);
    } catch {
      setError(true);
      setSessions([]);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const revoke = async (id) => {
    setBusyId(id);
    try {
      await kyloAPI.delete(`/users/me/sessions/${id}/`);
      setSessions((prev) => (prev || []).filter((s) => s.id !== id));
    } catch {
      toast.error("Could not sign out that device. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const signOutOthers = async () => {
    setSigningOut(true);
    try {
      await kyloAPI.post("/users/me/sessions/revoke-others/");
      setSessions((prev) => (prev || []).filter((s) => s.is_current));
    } catch {
      toast.error("Could not sign out other sessions. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  // Global logout: revokes EVERY session (this device too), then signs the
  // user out locally and redirects to /login.
  const logoutEverywhere = async () => {
    if (!(await confirm({
      title: "Sign out of all devices?",
      message: "This device is included — you'll need to log in again.",
      confirmLabel: "Sign out everywhere",
    }))) return;
    setSigningOutAll(true);
    try {
      await kyloAPI.post("/users/me/sessions/revoke-all/");
    } catch {
      // best-effort — log out locally regardless
    }
    await logout();
  };

  // Graceful fallback: API error, or a login that predates session tracking
  // (no sid claim, so nothing to list) → show the current device only.
  const rows =
    error || (sessions && sessions.length === 0)
      ? [{ id: "current", device: fallback.name, ip: null, is_current: true, last_seen: null, _fallback: true }]
      : sessions || [];

  const hasOthers = (sessions || []).some((s) => !s.is_current);

  return (
    <ContentSection
      title="Active sessions"
      subtitle="Devices currently signed in to your account."
    >
      {sessions === null ? (
        <p className="text-[13px] text-[var(--ink-500)] py-4">Loading sessions…</p>
      ) : (
        <>
          <div className="divide-y divide-[var(--hairline)]">
            {rows.map((s) => {
              const Icon = iconForDevice(s.device);
              const location = s.is_current
                ? s.ip ? `${s.ip} · Active now` : "Active now"
                : `${s.ip ? s.ip + " · " : ""}${formatRelative(s.last_seen)}`;
              return (
                <div key={s.id} className="flex items-center gap-3 py-4">
                  <span className="w-9 h-9 rounded-lg bg-[var(--surface-sunk)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-500)] shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold text-[var(--ink-900)]">{s.device}</span>
                      {s.is_current && (
                        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[var(--green-50)] text-[var(--green)] border border-[var(--green)]/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
                          This device
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-[var(--ink-500)] mt-0.5">{location}</p>
                  </div>
                  {!s.is_current && !s._fallback && (
                    <button
                      onClick={() => revoke(s.id)}
                      disabled={busyId === s.id}
                      className="text-[12.5px] font-semibold text-[var(--red)] hover:underline disabled:opacity-50"
                    >
                      {busyId === s.id ? "Signing out…" : "Revoke"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-2 mb-3 flex flex-col gap-2.5 items-start">
            {hasOthers && (
              <button
                onClick={signOutOthers}
                disabled={signingOut || signingOutAll}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--red)] hover:underline disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" />
                {signingOut ? "Signing out…" : "Sign out of all other sessions"}
              </button>
            )}
            <button
              onClick={logoutEverywhere}
              disabled={signingOutAll || signingOut}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-white bg-[var(--red)] hover:opacity-90 rounded-lg px-3 py-1.5 transition disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              {signingOutAll ? "Signing out…" : "Log out of all devices"}
            </button>
          </div>
        </>
      )}
    </ContentSection>
  );
}

// ─── Password card ──────────────────────────────────────────────────────────
function PasswordCard({ user }) {
  const isEmailUser = user?.auth_provider !== "google";
  const [editing, setEditing] = useState(false);
  const { logout } = useAuth();

  const lastChangedISO = user?.password_changed_at || user?.last_password_change;
  const lastChanged    = lastChangedISO ? formatRelative(lastChangedISO) : "Recently updated";

  const handlePasswordChanged = () => {
    setEditing(false);
    // Backend blacklists tokens, force re-auth after a beat.
    setTimeout(() => logout(), 1200);
  };

  if (!isEmailUser) {
    return (
      <ContentSection
        title="Password"
        subtitle="Signed in with Google. Password is managed by your Google account."
      >
        <div className="flex items-center gap-3 py-4">
          <span className="w-9 h-9 rounded-lg bg-orange-50 border border-orange-200/60 flex items-center justify-center text-orange-500 shrink-0">
            <KeyRound className="w-4 h-4" />
          </span>
          <div className="flex-1">
            <p className="text-[14px] font-semibold text-[var(--ink-900)]">Google SSO</p>
            <p className="text-[12.5px] text-[var(--ink-500)] mt-0.5">
              Visit your Google account to change your password.
            </p>
          </div>
        </div>
      </ContentSection>
    );
  }

  return (
    <ContentSection title="Password" subtitle={`Last changed ${lastChanged}.`}>
      {editing ? (
        <ChangePasswordForm
          onSuccess={handlePasswordChanged}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <div className="flex items-center justify-between py-4">
          <span className="font-mono text-[18px] tracking-[0.4em] text-[var(--ink-700)]">
            ••••••••
          </span>
          <button
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--surface)] border border-[var(--hairline-2)] text-[13px] font-semibold text-[var(--ink-800)] hover:bg-[var(--surface-sunk)] transition"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Change password
          </button>
        </div>
      )}
    </ContentSection>
  );
}

// ─── Main Section ───────────────────────────────────────────────────────────
export default function SecuritySection({ user, updateUser }) {
  return (
    <>
      <PasswordCard user={user} />

      <ContentSection
        title="Two-factor authentication"
        subtitle="Add an extra layer of security at sign-in."
      >
        <TwoFARow user={user} updateUser={updateUser} />
      </ContentSection>

      <ActiveSessionsCard />
    </>
  );
}
