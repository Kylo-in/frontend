// src/pages/dashboard/profile/sections/SecuritySection.jsx
import React, { useState } from "react";
import { Shield, ShieldCheck, ShieldOff, AlertTriangle } from "lucide-react";
import kyloAPI from "../../../../api/axiosClient";
import { useAuth } from "../../../../context/AuthContext";
import ContentSection from "../components/ContentSection";

// ─── Small reusable input ─────────────────────────────────────────────────────
function PasswordInput({ label, name, value, onChange, disabled, autoComplete }) {
  return (
    <div>
      <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-1.5">
        {label}
      </label>
      <input
        type="password"
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
        autoComplete={autoComplete}
        className="w-full text-sm text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
          disabled:bg-gray-50 disabled:text-gray-400 transition"
      />
    </div>
  );
}

// ─── Password Change Form ─────────────────────────────────────────────────────
function ChangePasswordForm({ onSuccess }) {
  const EMPTY = { current_password: "", new_password: "", confirm_password: "" };
  const [form, setForm]     = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(false);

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
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
      // Backend blacklists tokens & clears cookies — let parent know
      // so it can redirect to login if needed.
      if (onSuccess) onSuccess();
    } catch (err) {
      const httpStatus = err?.response?.status;
      const data       = err?.response?.data;

      if (httpStatus === 429) {
        // Parse seconds from DRF throttle message and show a human-readable wait.
        const detail = data?.detail || "";
        const match  = detail.match(/([0-9]+)\s*second/);
        let wait     = "a while";
        if (match) {
          const secs = parseInt(match[1], 10);
          if (secs < 60)   wait = secs + (secs === 1 ? " second" : " seconds");
          else if (secs < 3600) { const m = Math.ceil(secs / 60);  wait = m + (m === 1 ? " minute" : " minutes"); }
          else                  { const h = Math.ceil(secs / 3600); wait = h + (h === 1 ? " hour"   : " hours");   }
        }
        setErrors({ form: "Too many attempts. Please wait " + wait + " before trying again." });
        return;
      }

      // Field-level errors: { current_password: ["..."], new_password: ["..."] }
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
    <form onSubmit={handleSubmit} noValidate>
      <div className="space-y-4">
        <PasswordInput
          label="Current Password"
          name="current_password"
          value={form.current_password}
          onChange={handleChange}
          disabled={saving}
          autoComplete="current-password"
        />
        {errors.current_password && (
          <p className="text-xs text-red-500 -mt-2">{errors.current_password}</p>
        )}

        <PasswordInput
          label="New Password"
          name="new_password"
          value={form.new_password}
          onChange={handleChange}
          disabled={saving}
          autoComplete="new-password"
        />
        {errors.new_password && (
          <p className="text-xs text-red-500 -mt-2">{errors.new_password}</p>
        )}

        <PasswordInput
          label="Confirm New Password"
          name="confirm_password"
          value={form.confirm_password}
          onChange={handleChange}
          disabled={saving}
          autoComplete="new-password"
        />
        {errors.confirm_password && (
          <p className="text-xs text-red-500 -mt-2">{errors.confirm_password}</p>
        )}

        {errors.form && (
          <div className="flex items-start gap-2.5 bg-red-50 border border-red-100 px-4 py-3 rounded-xl">
            <span className="text-red-400 flex-shrink-0">&#9888;</span>
            <p className="text-xs text-red-600 leading-relaxed">{errors.form}</p>
          </div>
        )}

        {success && (
          <p className="text-xs text-emerald-600 bg-emerald-50 px-4 py-2.5 rounded-xl font-semibold">
            ✓ Password updated successfully. Please log in again.
          </p>
        )}
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 bg-[#0D7FFF] text-white text-sm font-semibold rounded-xl
            hover:bg-blue-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? "Updating..." : "Update Password"}
        </button>
      </div>
    </form>
  );
}

// ─── 2FA Row ──────────────────────────────────────────────────────────────────
function TwoFARow({ user, updateUser }) {
  const enabled     = !!user?.two_fa_enabled;
  const isEmailUser = user?.auth_provider === "email";

  const [showConfirm, setShowConfirm] = useState(false);
  const [password, setPassword]       = useState("");
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState("");

  // ── Google SSO users — 2FA managed by Google ──────────────────────────────
  if (!isEmailUser) {
  return (
    <div className="flex items-start gap-3 py-4">
      <div className="w-9 h-9 rounded-xl bg-orange-50 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Shield className="w-4 h-4 text-orange-500" />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-900">
            Managed by Google
          </p>
          <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
            Two-factor authentication is handled by your Google account. You can manage it at{" "}

            <a href="https://myaccount.google.com/security"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-500 hover:underline"
            >
              myaccount.google.com
            </a>
          </p>
        </div>
      </div>
    );
  }

  // ── Email users — full 2FA toggle ──────────────────────────────────────────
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
      <div className="flex items-center justify-between py-4">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center
            ${enabled ? "bg-emerald-50" : "bg-gray-100"}`}
          >
            {enabled
              ? <ShieldCheck className="w-4 h-4 text-emerald-600" />
              : <ShieldOff   className="w-4 h-4 text-gray-400" />
            }
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">
              Two-Factor Authentication
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              {enabled
                ? "Your account has an extra layer of protection."
                : "Add a second verification step at login."}
            </p>
          </div>
        </div>

        <button
          onClick={openConfirm}
          className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition
            ${enabled
              ? "text-red-500 bg-red-50 hover:bg-red-100"
              : "text-blue-600 bg-blue-50 hover:bg-blue-100"
            }`}
        >
          {enabled ? "Disable" : "Enable"}
        </button>
      </div>

      {showConfirm && (
        <div className="mb-4 bg-gray-50 border border-gray-100 rounded-xl p-4 space-y-3">
          <p className="text-xs text-gray-600 font-medium">
            {enabled ? "Confirm you want to disable 2FA." : "Confirm you want to enable 2FA."}
          </p>

          <div>
            <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(""); }}
              disabled={saving}
              placeholder="Enter your password to confirm"
              autoComplete="current-password"
              className="w-full text-sm border border-gray-200 rounded-xl px-4 py-2.5
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                disabled:opacity-50 transition"
            />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="flex gap-2 justify-end">
            <button
              onClick={closeConfirm}
              disabled={saving}
              className="px-4 py-1.5 text-xs font-semibold text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleToggle}
              disabled={saving || !password}
              className={`px-4 py-1.5 text-xs font-semibold text-white rounded-lg transition
                disabled:opacity-50 disabled:cursor-not-allowed
                ${enabled ? "bg-red-500 hover:bg-red-600" : "bg-[#0D7FFF] hover:bg-blue-600"}`}
            >
              {saving ? "Saving..." : enabled ? "Yes, Disable" : "Yes, Enable"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Delete Account Zone ──────────────────────────────────────────────────────
function DeleteAccountZone() {
  const { logout } = useAuth();

  const [open, setOpen]     = useState(false);
  const [confirm, setConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError]   = useState("");

  // User must type DELETE to confirm — prevents accidental deletion
  const REQUIRED = "DELETE";
  const ready     = confirm.trim() === REQUIRED;

  const handleDelete = async () => {
    if (!ready) return;
    setDeleting(true);
    setError("");
    try {
      await kyloAPI.delete("/users/me/delete/");
      // Backend returns 204, clears cookies, blacklists tokens.
      // We still call logout() to clear localStorage and redirect.
      logout();
    } catch (err) {
      const data = err?.response?.data;
      setError(data?.detail || "Failed to delete account. Try again.");
      setDeleting(false);
    }
  };

  return (
    <div className="bg-white border border-red-100 rounded-2xl shadow-sm overflow-hidden mb-5">
      <div className="px-6 py-5 border-b border-red-50 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-red-500" />
        <h3 className="text-sm font-semibold text-red-600">Danger Zone</h3>
      </div>
      <div className="px-6 py-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-gray-900">Delete Account</p>
            <p className="text-xs text-gray-400 mt-0.5 max-w-sm">
              Permanently deactivates your account. Your data is retained for 30 days
              and then purged. This cannot be undone.
            </p>
          </div>
          <button
            onClick={() => { setOpen(true); setConfirm(""); setError(""); }}
            className="flex-shrink-0 text-xs font-semibold text-red-500 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition"
          >
            Delete Account
          </button>
        </div>

        {/* ── Confirmation panel ── */}
        {open && (
          <div className="mt-5 bg-red-50 border border-red-100 rounded-xl p-5 space-y-4">
            <p className="text-xs text-gray-700 leading-relaxed">
              This will <strong>immediately deactivate</strong> your account and log you out
              on all devices. Type{" "}
              <code className="bg-white border border-red-200 text-red-600 px-1.5 py-0.5 rounded text-[11px] font-mono">
                {REQUIRED}
              </code>{" "}
              to confirm.
            </p>

            <input
              type="text"
              value={confirm}
              onChange={(e) => { setConfirm(e.target.value); setError(""); }}
              disabled={deleting}
              placeholder={`Type ${REQUIRED} to confirm`}
              className="w-full text-sm border border-red-200 bg-white rounded-xl px-4 py-2.5
                focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-transparent
                disabled:opacity-50 transition"
            />

            {error && (
              <p className="text-xs text-red-500">{error}</p>
            )}

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setOpen(false)}
                disabled={deleting}
                className="px-4 py-1.5 text-xs font-semibold text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={!ready || deleting}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-red-500 hover:bg-red-600 rounded-lg transition
                  disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {deleting ? "Deleting..." : "Yes, Delete My Account"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Section ─────────────────────────────────────────────────────────────
export default function SecuritySection({ user, updateUser }) {
  const { logout } = useAuth();
  const isEmailUser = user?.auth_provider === "email";

  // After a successful password change the backend clears cookies & blacklists
  // tokens. We give a 2s grace period for the success message to show, then
  // force a logout so the user re-authenticates with their new password.
  const handlePasswordChanged = () => {
    setTimeout(() => logout(), 2000);
  };

  return (
    <>
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-900">Security</h2>
        <p className="text-sm text-gray-400 mt-0.5">
          Manage your password and account security
        </p>
      </div>

      {/* ── Password change — email users only ── */}
      {isEmailUser ? (
        <ContentSection
          title="Change Password"
          subtitle="Choose a strong password you haven't used before"
        >
          <div className="py-4">
            <ChangePasswordForm onSuccess={handlePasswordChanged} />
          </div>
        </ContentSection>
      ) : (
        <ContentSection title="Password">
          <div className="py-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-orange-50 flex items-center justify-center">
                <Shield className="w-4 h-4 text-orange-500" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Signed in with Google
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Password management is handled by your Google account.
                </p>
              </div>
            </div>
          </div>
        </ContentSection>
      )}

      {/* ── 2FA ── */}
      <ContentSection
        title="Two-Factor Authentication"
        subtitle="Secure your account with a second verification step"
      >
        <TwoFARow user={user} updateUser={updateUser} />
      </ContentSection>

      {/* ── Danger zone ── */}
      <DeleteAccountZone />
    </>
  );
}