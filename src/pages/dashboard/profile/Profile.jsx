// src/pages/dashboard/ProfilePage.jsx
import React, { useState, useRef } from "react";
import {
  User, Lock, CreditCard, Camera, Check, X,
  Eye, EyeOff, Bell, Trash2, LogOut, Smartphone,
  AlertCircle, ChevronRight, FileText, HelpCircle,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { useNavigate } from "react-router-dom";

// ─── Sidebar Nav Item ─────────────────────────────────────────────────────────
function NavItem({ icon: Icon, label, active, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 text-left
        ${danger
          ? "text-red-500 hover:bg-red-50"
          : active
            ? "bg-indigo-50 text-indigo-700"
            : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        }`}
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
        ${danger ? "bg-red-50" : active ? "bg-indigo-100" : "bg-gray-100"}`}
      >
        <Icon className="w-4 h-4" />
      </div>
      <span className="flex-1">{label}</span>
      {active && !danger && (
        <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
      )}
    </button>
  );
}

// ─── Editable Field ───────────────────────────────────────────────────────────
function EditableField({ label, value, type = "text", placeholder, onSave }) {
  const [editing, setEditing] = useState(false);
  const [localVal, setLocalVal] = useState(value || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const inputRef = useRef(null);

  const startEdit = () => {
    setEditing(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const cancel = () => {
    setLocalVal(value || "");
    setEditing(false);
  };

  const save = async () => {
    if (!localVal.trim()) return;
    setSaving(true);
    try {
      if (onSave) await onSave(localVal.trim());
      setSaved(true);
      setEditing(false);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center justify-between py-4 border-b border-gray-50 last:border-0">
      <div className="flex-1 min-w-0 mr-4">
        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-1">
          {label}
        </p>
        {editing ? (
          <input
            ref={inputRef}
            type={type}
            value={localVal}
            onChange={(e) => setLocalVal(e.target.value)}
            placeholder={placeholder}
            disabled={saving}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") cancel();
            }}
            className="w-full text-sm text-gray-900 border-b-2 border-[#0D7FFF] bg-transparent focus:outline-none py-0.5"
          />
        ) : (
          <p className="text-sm font-medium text-gray-900 truncate">
            {value || <span className="text-gray-300 italic font-normal">Not set</span>}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {saved && !editing && (
          <span className="flex items-center gap-1 text-xs text-emerald-600 font-semibold">
            <Check className="w-3.5 h-3.5" /> Saved
          </span>
        )}
        {editing ? (
          <>
            <button onClick={cancel} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition">
              <X className="w-4 h-4" />
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="px-4 py-1.5 bg-[#0D7FFF] text-white text-xs font-semibold rounded-lg hover:bg-blue-600 transition disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </>
        ) : (
          <button
            onClick={startEdit}
            className="text-xs font-semibold text-[#0D7FFF] bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition"
          >
            {value ? "Edit" : "Add"}
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Toggle Row ───────────────────────────────────────────────────────────────
function ToggleRow({ label, description, enabled, onChange }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-gray-50 last:border-0">
      <div className="flex-1 pr-6">
        <p className="text-sm font-medium text-gray-900">{label}</p>
        {description && <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{description}</p>}
      </div>
      <button
        onClick={() => onChange(!enabled)}
        className={`relative w-11 h-6 rounded-full transition-colors duration-300 focus:outline-none flex-shrink-0 ${
          enabled ? "bg-[#0D7FFF]" : "bg-gray-200"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-300 ${
            enabled ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

// ─── Password Section ─────────────────────────────────────────────────────────
function PasswordSection() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const getStrength = () => {
    if (!newPass) return { score: 0, label: "", color: "" };
    let s = 0;
    if (newPass.length >= 8) s++;
    if (/[A-Z]/.test(newPass)) s++;
    if (/[0-9]/.test(newPass)) s++;
    if (/[^A-Za-z0-9]/.test(newPass)) s++;
    const map = [{}, { label: "Weak", color: "bg-red-400" }, { label: "Fair", color: "bg-orange-400" }, { label: "Good", color: "bg-blue-400" }, { label: "Strong", color: "bg-emerald-500" }];
    return { score: s, ...map[s] };
  };
  const str = getStrength();

  const submit = async () => {
    setError("");
    if (newPass !== confirm) { setError("Passwords don't match."); return; }
    if (newPass.length < 8)  { setError("Must be at least 8 characters."); return; }
    setSaving(true);
    await new Promise(r => setTimeout(r, 900)); // TODO: replace with API call
    setSaving(false);
    setSuccess(true);
    setCurrent(""); setNewPass(""); setConfirm("");
    setTimeout(() => { setSuccess(false); setOpen(false); }, 2000);
  };

  return (
    <div className="py-4 border-b border-gray-50 last:border-0">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-900">Password</p>
          <p className="text-xs text-gray-400 mt-0.5">Last changed: Never</p>
        </div>
        <button
          onClick={() => { setOpen(!open); setError(""); }}
          className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition ${
            open ? "text-gray-500 bg-gray-100 hover:bg-gray-200" : "text-[#0D7FFF] bg-blue-50 hover:bg-blue-100"
          }`}
        >
          {open ? "Cancel" : "Change"}
        </button>
      </div>

      {open && (
        <div className="mt-5 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
          {/* Current */}
          <div>
            <label className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest block mb-1.5">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                value={current}
                onChange={e => setCurrent(e.target.value)}
                placeholder="Enter current password"
                className="w-full text-sm border border-gray-200 rounded-xl px-4 py-2.5 pr-10 bg-gray-50 focus:bg-white focus:outline-none focus:border-[#0D7FFF] transition"
              />
              <button onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* New */}
          <div>
            <label className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest block mb-1.5">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                value={newPass}
                onChange={e => setNewPass(e.target.value)}
                placeholder="Min. 8 characters"
                className="w-full text-sm border border-gray-200 rounded-xl px-4 py-2.5 pr-10 bg-gray-50 focus:bg-white focus:outline-none focus:border-[#0D7FFF] transition"
              />
              <button onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {newPass && (
              <div className="mt-2">
                <div className="flex gap-1">
                  {[1,2,3,4].map(i => (
                    <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-300 ${i <= str.score ? str.color : "bg-gray-200"}`} />
                  ))}
                </div>
                <p className="text-xs text-gray-400 mt-1">{str.label}</p>
              </div>
            )}
          </div>

          {/* Confirm */}
          <div>
            <label className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest block mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              placeholder="Repeat new password"
              className="w-full text-sm border border-gray-200 rounded-xl px-4 py-2.5 bg-gray-50 focus:bg-white focus:outline-none focus:border-[#0D7FFF] transition"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-600 text-xs bg-red-50 border border-red-100 rounded-xl px-3 py-2.5">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" /> {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 text-emerald-600 text-xs bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2.5">
              <Check className="w-3.5 h-3.5 flex-shrink-0" /> Password updated successfully!
            </div>
          )}

          <button
            onClick={submit}
            disabled={saving || !current || !newPass || !confirm}
            className="w-full py-2.5 bg-[#0D7FFF] text-white text-sm font-semibold rounded-xl hover:bg-blue-600 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving ? "Updating..." : "Update Password"}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Content Section Wrapper ──────────────────────────────────────────────────
function ContentSection({ title, subtitle, children }) {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden mb-5">
      <div className="px-6 py-5 border-b border-gray-50">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      <div className="px-6 py-2">{children}</div>
    </div>
  );
}

// ─── Nav Sections Config ──────────────────────────────────────────────────────
const SECTIONS = [
  { id: "profile",       label: "Profile",       icon: User },
  { id: "security",      label: "Security",       icon: Lock },
  { id: "notifications", label: "Notifications",  icon: Bell },
  { id: "subscription",  label: "Subscription",   icon: CreditCard },
  { id: "help",          label: "Help & Support", icon: HelpCircle },
];

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("profile");

  const [twoFA,        setTwoFA]        = useState(false);
  const [loginAlerts,  setLoginAlerts]  = useState(true);
  const [emailNotifs,  setEmailNotifs]  = useState(true);
  const [marketing,    setMarketing]    = useState(false);
  const [weeklyDigest, setWeeklyDigest] = useState(true);

  const userName  = user?.full_name || user?.name || "User";
  const userEmail = user?.email || "user@example.com";

  const getInitials = () => {
    if (user?.full_name) return user.full_name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
    if (user?.email) return user.email.charAt(0).toUpperCase();
    return "U";
  };

  return (
    <div className="flex gap-6 w-full max-w-5xl mx-auto">

      {/* ── LEFT SIDEBAR ── */}
      <div className="w-56 flex-shrink-0">

        {/* Avatar card */}
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-5 mb-4 text-center">
          <div className="relative inline-block mb-3">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0D7FFF] to-indigo-600 text-white flex items-center justify-center text-xl font-bold uppercase shadow-lg shadow-blue-100 select-none">
              {getInitials()}
            </div>
            <button className="absolute -bottom-2 -right-2 w-6 h-6 bg-white border border-gray-200 rounded-full flex items-center justify-center shadow-sm hover:bg-gray-50 transition">
              <Camera className="w-3 h-3 text-gray-500" />
            </button>
          </div>
          <p className="text-sm font-semibold text-gray-900 truncate">{userName}</p>
          <p className="text-xs text-gray-400 truncate mt-0.5">{userEmail}</p>
          <span className="inline-flex items-center gap-1.5 mt-3 bg-indigo-50 text-indigo-700 text-[11px] font-semibold px-3 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 inline-block" />
            Free Plan
          </span>
        </div>

        {/* Nav links */}
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-2">
          <div className="space-y-0.5">
            {SECTIONS.map(({ id, label, icon }) => (
              <NavItem
                key={id}
                icon={icon}
                label={label}
                active={activeSection === id}
                onClick={() => setActiveSection(id)}
              />
            ))}
          </div>
          <div className="border-t border-gray-100 mt-2 pt-2">
            <NavItem
              icon={LogOut}
              label="Log out"
              danger
              onClick={() => { logout(); navigate("/login"); }}
            />
          </div>
        </div>
      </div>

      {/* ── RIGHT CONTENT ── */}
      <div className="flex-1 min-w-0">

        {/* PROFILE */}
        {activeSection === "profile" && (
          <>
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-gray-900">Profile</h2>
              <p className="text-sm text-gray-400 mt-0.5">Manage your personal information</p>
            </div>

            <ContentSection title="Personal Information" subtitle="Visible on your account and communications">
              <EditableField label="Full Name"             value={userName}      placeholder="Your full name"       onSave={async () => {}} />
              <EditableField label="Email Address"         value={userEmail}     type="email" placeholder="you@example.com" onSave={async () => {}} />
              <EditableField label="Phone Number"          value={user?.phone}   type="tel"   placeholder="+1 (555) 000-0000" onSave={async () => {}} />
            </ContentSection>

            <div className="bg-white border border-red-100 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-red-50">
                <h3 className="text-sm font-semibold text-red-500">Danger Zone</h3>
                <p className="text-xs text-gray-400 mt-0.5">Permanent and irreversible actions</p>
              </div>
              <div className="px-6 py-5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">Delete Account</p>
                  <p className="text-xs text-gray-400 mt-0.5 max-w-xs">
                    Your account and all associated data will be permanently removed.
                  </p>
                </div>
                <button className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-red-600 border border-red-200 rounded-xl hover:bg-red-50 transition flex-shrink-0 ml-4">
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </div>
            </div>
          </>
        )}

        {/* SECURITY */}
        {activeSection === "security" && (
          <>
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-gray-900">Security</h2>
              <p className="text-sm text-gray-400 mt-0.5">Manage your password and account protection</p>
            </div>

            <ContentSection title="Password" subtitle="Use a strong password you don't use elsewhere">
              <PasswordSection />
            </ContentSection>

            <ContentSection title="Two-Factor Authentication" subtitle="Require a second step when signing in">
              <ToggleRow
                label="Enable 2FA"
                description="Use Google Authenticator or Authy to verify each login."
                enabled={twoFA}
                onChange={setTwoFA}
              />
              {twoFA && (
                <div className="pb-4 animate-in fade-in duration-300">
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                      <Smartphone className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-emerald-800">2FA is active</p>
                      <p className="text-xs text-emerald-600 mt-0.5">Your account is protected with a second verification step.</p>
                      <button className="text-xs font-semibold text-emerald-700 underline mt-2 hover:text-emerald-900">
                        View backup codes
                      </button>
                    </div>
                  </div>
                </div>
              )}
              <ToggleRow
                label="Login Alerts"
                description="Get an email when a new device signs into your account."
                enabled={loginAlerts}
                onChange={setLoginAlerts}
              />
            </ContentSection>

            <ContentSection title="Active Sessions" subtitle="Devices currently signed into your account">
              <div className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center">
                    <Smartphone className="w-4 h-4 text-gray-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Current device</p>
                    <p className="text-xs text-gray-400">Chrome · macOS · Active now</p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">
                  Current
                </span>
              </div>
              <div className="pb-3 pt-3 border-t border-gray-50">
                <button className="text-xs font-semibold text-red-500 hover:text-red-600 transition">
                  Sign out of all other sessions
                </button>
              </div>
            </ContentSection>
          </>
        )}

        {/* NOTIFICATIONS */}
        {activeSection === "notifications" && (
          <>
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-gray-900">Notifications</h2>
              <p className="text-sm text-gray-400 mt-0.5">Choose what you hear from us and when</p>
            </div>
            <ContentSection title="Email Notifications" subtitle="Sent to your registered email address">
              <ToggleRow label="Security Alerts"      description="Login attempts, password changes, and suspicious activity." enabled={loginAlerts}  onChange={setLoginAlerts}  />
              <ToggleRow label="Product Updates"      description="New features, improvements, and release notes."             enabled={emailNotifs}  onChange={setEmailNotifs}  />
              <ToggleRow label="Weekly Digest"        description="A weekly summary of your chatbot performance."              enabled={weeklyDigest} onChange={setWeeklyDigest} />
              <ToggleRow label="Marketing & Offers"   description="Tips, promotions, and news from Kylo."                     enabled={marketing}    onChange={setMarketing}    />
            </ContentSection>
          </>
        )}

        {/* SUBSCRIPTION */}
        {activeSection === "subscription" && (
          <>
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-gray-900">Subscription</h2>
              <p className="text-sm text-gray-400 mt-0.5">Manage your plan and billing details</p>
            </div>
            <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
              <div className="flex flex-col items-center justify-center py-20 text-center px-8">
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-5">
                  <CreditCard className="w-7 h-7 text-indigo-300" />
                </div>
                <h3 className="text-base font-semibold text-gray-700">Billing coming soon</h3>
                <p className="text-sm text-gray-400 mt-2 max-w-xs leading-relaxed">
                  Plan management, invoices, and payment details will be available here shortly.
                </p>
              </div>
            </div>
          </>
        )}

        {/* HELP */}
        {activeSection === "help" && (
          <>
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-gray-900">Help & Support</h2>
              <p className="text-sm text-gray-400 mt-0.5">Resources and contact options</p>
            </div>
            <ContentSection title="Resources">
              {[
                { label: "Documentation",    desc: "Guides, API references and tutorials", icon: FileText },
                { label: "Contact Support",  desc: "Chat with our team",                   icon: HelpCircle },
                { label: "Terms & Policies", desc: "Privacy policy and terms of use",       icon: FileText },
              ].map(({ label, desc, icon: Icon }) => (
                <button
                  key={label}
                  className="w-full flex items-center justify-between py-4 border-b border-gray-50 last:border-0 group text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gray-100 group-hover:bg-indigo-50 flex items-center justify-center transition">
                      <Icon className="w-4 h-4 text-gray-500 group-hover:text-indigo-600 transition" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{label}</p>
                      <p className="text-xs text-gray-400">{desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-gray-500 transition" />
                </button>
              ))}
            </ContentSection>
          </>
        )}

      </div>
    </div>
  );
}