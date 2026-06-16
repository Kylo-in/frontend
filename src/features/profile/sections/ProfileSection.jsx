// src/features/profile/sections/ProfileSection.jsx
import React, { useState } from "react";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import {
  User, Mail, Phone, Building, KeyRound, CalendarDays, Trash2,
} from "lucide-react";
import kyloAPI from "@/services/apiClient";
import { toast } from "@/lib/toast";
import ContentSection from "../components/ContentSection";
import EditableField from "../components/EditableField";

// Inject styles directly into the component to avoid CSS file path issues
const phoneStyles = `
  .kylo-phone .flag-dropdown {
    border-radius: 8px 0 0 8px !important;
    border: 1px solid var(--hairline) !important;
    border-right: none !important;
    background-color: var(--surface-sunk) !important;
  }
  .kylo-phone .flag-dropdown:hover { background-color: var(--surface) !important; }
  .kylo-phone .flag-dropdown.open  {
    border-radius: 8px 0 0 8px !important;
    background-color: var(--surface) !important;
    z-index: 99999 !important;
  }
  .kylo-phone .flag-dropdown.open .country-list {
    z-index: 99999 !important;
    width: 320px !important;
    max-height: 200px !important;
    border-radius: 10px !important;
    box-shadow: var(--shadow-lg) !important;
    border: 1px solid var(--hairline) !important;
    margin-top: 4px !important;
    overflow-y: auto !important;
    position: fixed !important;
    background: var(--surface) !important;
    color: var(--ink-800) !important;
  }
  .kylo-phone .country-list .search {
    padding: 8px 8px 4px !important;
    background: var(--surface) !important;
    position: sticky !important;
    top: 0 !important;
    z-index: 1 !important;
  }
  .kylo-phone .country-list .search-box {
    width: 100% !important;
    padding: 7px 12px !important;
    border: 1px solid var(--hairline) !important;
    border-radius: 7px !important;
    font-size: 13px !important;
    outline: none !important;
    box-sizing: border-box !important;
    background: var(--surface) !important;
    color: var(--ink-800) !important;
  }
  .kylo-phone .country-list .search-box:focus { border-color: var(--accent) !important; }
  .kylo-phone .country-list .country {
    padding: 8px 12px !important;
    font-size: 13px !important;
    display: flex !important;
    align-items: center !important;
    gap: 8px !important;
  }
  .kylo-phone .country-list .country:hover     { background-color: var(--surface-sunk) !important; }
  .kylo-phone .country-list .country.highlight { background-color: var(--accent-50) !important; }
  .kylo-phone .form-control {
    width: 100% !important;
    height: 42px !important;
    font-size: 14px !important;
    border-radius: 8px !important;
    border: 1px solid var(--hairline) !important;
    background-color: var(--surface-sunk) !important;
    color: var(--ink-800) !important;
    padding-left: 52px !important;
  }
  .kylo-phone .form-control:focus {
    border-color: var(--accent) !important;
    box-shadow: 0 0 0 3px color-mix(in oklch, var(--accent) 22%, transparent) !important;
    background-color: var(--surface) !important;
    outline: none !important;
  }
  .kylo-phone.error .form-control   { border-color: var(--red) !important; }
  .kylo-phone.error .flag-dropdown  { border-color: var(--red) !important; }
`;

export default function ProfileSection({ user, updateUser }) {
  const initialPhone =
    user?.phone_country_code && user?.phone_number
      ? `${user.phone_country_code.replace("+", "")}${user.phone_number.replace(/\s/g, "")}`
      : "";

  const [phone, setPhone]               = useState(initialPhone);
  const [phoneEditing, setPhoneEditing] = useState(false);
  const [phoneLoading, setPhoneLoading] = useState(false);
  const [phoneError, setPhoneError]     = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // ── Save full_name ─────────────────────────────────────────────────────────
  const handleSaveName = async (value) => {
    try {
      const { data } = await kyloAPI.patch("/users/me/update/", { full_name: value });
      updateUser(data.user);
      toast.success("Name updated.");
    } catch {
      toast.error("Could not update name. Please try again.");
      throw new Error("save failed"); // bubble so EditableField stays in edit mode
    }
  };

  // ── Save business name ─────────────────────────────────────────────────────
  const handleSaveBusiness = async (value) => {
    try {
      const { data } = await kyloAPI.patch("/users/me/update/", { business_name: value });
      updateUser(data.user);
      toast.success("Business updated.");
    } catch {
      toast.error("Could not update business name.");
      throw new Error("save failed");
    }
  };

  // ── Save phone ─────────────────────────────────────────────────────────────
  const handleSavePhone = async () => {
    setPhoneError("");

    if (phone && phone.length < 7) {
      setPhoneError("Enter a valid phone number.");
      return;
    }

    setPhoneLoading(true);
    try {
      const { data } = await kyloAPI.patch("/users/me/update/", {
        phone_number: phone || null,
        phone_country_code: null,
      });
      updateUser(data.user);
      setPhoneEditing(false);
      toast.success("Phone number updated.");
    } catch (err) {
      setPhoneError(
        err.response?.data?.phone_number?.[0] ||
        err.response?.data?.non_field_errors?.[0] ||
        "Failed to update phone number."
      );
    } finally {
      setPhoneLoading(false);
    }
  };

  const handleCancelPhone = () => {
    setPhone(initialPhone);
    setPhoneError("");
    setPhoneEditing(false);
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await kyloAPI.delete("/users/me/delete/");
      window.location.href = "/login";
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Could not delete account.");
      setDeleting(false);
    }
  };

  const displayPhone =
    user?.phone_country_code && user?.phone_number
      ? `${user.phone_country_code} ${user.phone_number}`
      : "";

  // Member-since formatting
  const memberSince = user?.date_joined || user?.created_at;
  const memberSinceLabel = memberSince
    ? new Date(memberSince).toLocaleDateString("en-GB", {
        day: "numeric", month: "long", year: "numeric",
      })
    : "—";

  const isGoogle    = user?.auth_provider === "google";
  const loginLabel  = isGoogle ? "Google" : "Email and password";
  const loginBadge  = isGoogle ? "Google" : "Email";
  const loginBadgeBg = isGoogle
    ? "bg-orange-50 text-orange-600 border-orange-200/60"
    : "bg-[var(--accent-50)] text-[var(--accent)] border-[var(--accent-100)]";

  return (
    <>
      <style>{phoneStyles}</style>

      {/* ── Personal information ── */}
      <ContentSection
        title="Personal information"
        subtitle="This appears on invoices and in conversations you join."
      >
        <EditableField
          icon={User}
          label="Full name"
          value={user?.full_name}
          placeholder="Enter your full name"
          onSave={handleSaveName}
        />

        <EditableField
          icon={Mail}
          label="Email address"
          value={user?.email}
          disabled
          trailing={
            user?.is_email_verified ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--green-50)] text-[var(--green)] border border-[var(--green)]/20">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
                Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--red-50)] text-[var(--red)] border border-[var(--red)]/20">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--red)]" />
                Unverified
              </span>
            )
          }
        />

        {/* Phone — special-cased because it uses the PhoneInput widget */}
        <div className="flex items-center gap-3 py-4 border-b border-[var(--hairline)]">
          <span className="w-9 h-9 rounded-lg bg-[var(--surface-sunk)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-500)] shrink-0">
            <Phone className="w-4 h-4" />
          </span>

          <div className="flex-1 min-w-0">
            <p className="text-[10.5px] font-semibold text-[var(--ink-400)] uppercase tracking-widest">
              Phone number
            </p>

            {phoneEditing ? (
              <div className="mt-2">
                <PhoneInput
                  country="in"
                  value={phone}
                  onChange={(val) => { setPhone(val); setPhoneError(""); }}
                  enableSearch
                  disableSearchIcon={false}
                  searchPlaceholder="Search country..."
                  searchNotFound="No country found"
                  containerClass={`kylo-phone${phoneError ? " error" : ""}`}
                  inputProps={{ name: "phone", autoComplete: "tel" }}
                />
                {phoneError && (
                  <p className="text-[var(--red)] text-xs mt-1.5 font-medium">{phoneError}</p>
                )}
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={handleSavePhone}
                    disabled={phoneLoading}
                    className="text-xs font-semibold px-3 py-1.5 bg-[var(--accent)] text-white rounded-lg hover:opacity-90 disabled:opacity-50 transition"
                  >
                    {phoneLoading ? "Saving…" : "Save"}
                  </button>
                  <button
                    onClick={handleCancelPhone}
                    disabled={phoneLoading}
                    className="text-xs font-semibold px-3 py-1.5 bg-[var(--surface-sunk)] text-[var(--ink-700)] rounded-lg hover:bg-[var(--hairline)] disabled:opacity-50 transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[14px] font-medium text-[var(--ink-900)] mt-0.5">
                {displayPhone || (
                  <span className="text-[var(--ink-400)] italic font-normal">Add a number for SMS alerts</span>
                )}
              </p>
            )}
          </div>

          {!phoneEditing && (
            <button
              onClick={() => setPhoneEditing(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] bg-[var(--accent-50)] hover:opacity-80 px-3 py-1.5 rounded-lg transition shrink-0"
            >
              {user?.phone_number ? "Edit" : "+ Add"}
            </button>
          )}
        </div>

        <EditableField
          icon={Building}
          label="Business"
          value={user?.business_name}
          placeholder="Add your business name"
          onSave={handleSaveBusiness}
        />
      </ContentSection>

      {/* ── Account details ── */}
      <ContentSection title="Account details">
        <div className="flex items-center gap-3 py-4 border-b border-[var(--hairline)]">
          <span className="w-9 h-9 rounded-lg bg-[var(--surface-sunk)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-500)] shrink-0">
            <KeyRound className="w-4 h-4" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[10.5px] font-semibold text-[var(--ink-400)] uppercase tracking-widest">
              Login method
            </p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[14px] font-medium text-[var(--ink-900)]">{loginLabel}</span>
              <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${loginBadgeBg}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isGoogle ? "bg-orange-500" : "bg-[var(--accent)]"}`} />
                {loginBadge}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 py-4">
          <span className="w-9 h-9 rounded-lg bg-[var(--surface-sunk)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-500)] shrink-0">
            <CalendarDays className="w-4 h-4" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[10.5px] font-semibold text-[var(--ink-400)] uppercase tracking-widest">
              Member since
            </p>
            <p className="text-[14px] font-medium text-[var(--ink-900)] mt-0.5">
              {memberSinceLabel}
            </p>
          </div>
        </div>
      </ContentSection>

      {/* ── Danger zone ── */}
      <ContentSection
        tone="danger"
        title="Danger zone"
        subtitle="Permanently delete your account and all associated data."
      >
        <div className="flex items-center justify-between py-4">
          <p className="text-[13px] text-[var(--ink-500)] flex-1 mr-4">
            This action cannot be undone. All bots, conversations and invoices will be removed.
          </p>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--red)] text-white text-[13px] font-semibold hover:opacity-90 transition shrink-0"
          >
            <Trash2 className="w-4 h-4" />
            Delete account
          </button>
        </div>
      </ContentSection>

      {showDeleteConfirm && (
        <DeleteConfirmModal
          onCancel={() => setShowDeleteConfirm(false)}
          onConfirm={handleDeleteAccount}
          busy={deleting}
          email={user?.email}
        />
      )}
    </>
  );
}

// ─── Delete confirm ─────────────────────────────────────────────────────────
function DeleteConfirmModal({ onCancel, onConfirm, busy, email }) {
  const [typed, setTyped] = useState("");
  const matches = typed.trim() === (email || "");

  return (
    <div
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)",
        zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
      }}
      onClick={e => { if (e.target === e.currentTarget && !busy) onCancel(); }}
    >
      <div
        className="bg-[var(--surface)] rounded-2xl"
        style={{ width: "100%", maxWidth: 460, boxShadow: "var(--shadow-lg)" }}
      >
        <div className="px-6 pt-5 pb-3 border-b border-[var(--hairline)]">
          <h3 className="m-0 text-[16px] font-bold text-[var(--red)]">Delete account</h3>
          <p className="text-[13px] text-[var(--ink-500)] leading-relaxed mt-1">
            This permanently removes your account, all chatbots, conversations and invoices.
            Type your email to confirm.
          </p>
        </div>
        <div className="px-6 pt-4">
          <label className="text-[12px] font-semibold text-[var(--ink-700)]">
            Type <span className="font-mono bg-[var(--surface-sunk)] px-1.5 py-0.5 rounded">{email}</span>
          </label>
          <input
            value={typed}
            onChange={e => setTyped(e.target.value)}
            autoFocus
            disabled={busy}
            placeholder={email}
            className="w-full mt-2 px-3 py-2 rounded-lg border border-[var(--hairline-2)] text-[13px] bg-[var(--surface)] text-[var(--ink-800)] outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div className="px-6 py-5 flex gap-2 justify-end">
          <button
            onClick={onCancel}
            disabled={busy}
            className="px-4 py-2 rounded-lg text-[13px] font-semibold bg-[var(--surface)] border border-[var(--hairline-2)] text-[var(--ink-700)] disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!matches || busy}
            className={`px-4 py-2 rounded-lg text-[13px] font-bold text-white ${
              matches && !busy ? "bg-[var(--red)] hover:opacity-90" : "bg-[var(--surface-sunk)] text-[var(--ink-400)] cursor-not-allowed"
            }`}
          >
            {busy ? "Deleting…" : "Delete account"}
          </button>
        </div>
      </div>
    </div>
  );
}
