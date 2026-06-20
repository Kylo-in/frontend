// src/features/invite/AcceptInvitePage.jsx
//
// Invitee-side accept / decline screen (Team roadmap Epic 3).
//
// Reached via the tokenised link in the invite email (/invite?token=…). It is
// mounted OUTSIDE the public/protected route guards so it works whether or not
// the visitor is signed in:
//   • Signed-in user whose email matches  → Accept / Decline inline (3.2).
//   • Signed-out + already has an account  → prompt to sign in, then accept.
//   • Signed-out + no account              → route to signup carrying the token;
//     the backend turns the invite into a membership at signup (3.1).
//   • Invalid / expired / revoked / used   → a specific, friendly state (3.4).

import { useEffect, useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import {
  CheckCircle, XCircle, Clock, Loader, Users, LogIn, UserPlus, ShieldX,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getInvite, acceptInvite, declineInvite } from "@/services/teamService";
import { toast } from "@/lib/toast";

// Friendly copy for every dead-link state (Epic 3.4).
const DEAD = {
  expired:  { icon: Clock,   title: "This invitation has expired",
              body: "Invitations are valid for 14 days. Ask whoever invited you to send a fresh one." },
  revoked:  { icon: ShieldX, title: "This invitation was revoked",
              body: "The workspace owner cancelled this invite. Reach out to them if you think this is a mistake." },
  accepted: { icon: CheckCircle, title: "This invitation was already accepted",
              body: "You're already part of this workspace — just log in to get started." },
  declined: { icon: XCircle, title: "This invitation was declined",
              body: "You previously declined this invite. Ask for a new one if you've changed your mind." },
  invalid:  { icon: XCircle, title: "This invitation link is invalid",
              body: "The link looks broken or incomplete. Double-check the link in your email." },
};

function Shell({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4">
      <div className="relative w-full max-w-md mx-auto">
        <div className="bg-surface border border-border rounded-2xl shadow-md p-8 text-center">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function AcceptInvitePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const token = params.get("token") || "";

  const [info, setInfo] = useState(null);     // invite payload or null
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);     // "accepted" | "declined"

  useEffect(() => {
    if (!token) { setStatus("error"); setInfo({ state: "invalid" }); return; }
    getInvite(token)
      .then((data) => { setInfo(data); setStatus("ready"); })
      .catch((err) => {
        setStatus("error");
        setInfo({ state: err?.response?.data?.state || "invalid" });
      });
  }, [token]);

  const accept = async () => {
    setBusy(true);
    try {
      const res = await acceptInvite(token);
      setDone("accepted");
      toast.success(`You've joined ${res?.workspace_name || "the workspace"}.`);
      setTimeout(() => navigate("/chatbots", { replace: true }), 1800);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't accept the invitation.");
    } finally { setBusy(false); }
  };

  const decline = async () => {
    setBusy(true);
    try {
      await declineInvite(token);
      setDone("declined");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't decline the invitation.");
    } finally { setBusy(false); }
  };

  // ── Loading ──
  if (status === "loading" || authLoading) {
    return (
      <Shell>
        <div className="w-16 h-16 rounded-full bg-accent-50 flex items-center justify-center mx-auto mb-5">
          <Loader className="w-7 h-7 text-accent-600 animate-spin" />
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-text mb-2">Checking your invitation</h2>
        <p className="text-sm text-text-muted">One moment…</p>
      </Shell>
    );
  }

  // ── Post-action confirmation ──
  if (done === "accepted") {
    return (
      <Shell>
        <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-5">
          <CheckCircle className="w-7 h-7 text-success-500" />
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-text mb-2">You're in! 🎉</h2>
        <p className="text-sm text-text-muted">Taking you to your workspace…</p>
      </Shell>
    );
  }
  if (done === "declined") {
    return (
      <Shell>
        <div className="w-16 h-16 rounded-full bg-surface-sunken flex items-center justify-center mx-auto mb-5">
          <XCircle className="w-7 h-7 text-text-muted" />
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-text mb-2">Invitation declined</h2>
        <p className="text-sm text-text-muted mb-6">We've let the workspace owner know. You can close this tab.</p>
        <button onClick={() => navigate("/login")} className="w-full bg-text !text-bg font-semibold py-3 rounded-xl shadow-md hover:shadow-lg transition-all">
          Go to Kylo
        </button>
      </Shell>
    );
  }

  // ── Dead-link states (Epic 3.4) ──
  const state = info?.state;
  if (state && state !== "valid") {
    const d = DEAD[state] || DEAD.invalid;
    const Icon = d.icon;
    return (
      <Shell>
        <div className="w-16 h-16 rounded-full bg-error-50 flex items-center justify-center mx-auto mb-5">
          <Icon className="w-7 h-7 text-error-500" />
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-text mb-2">{d.title}</h2>
        <p className="text-sm text-text-muted mb-6">{d.body}</p>
        <button onClick={() => navigate("/login")} className="w-full bg-text !text-bg font-semibold py-3 rounded-xl shadow-md hover:shadow-lg transition-all">
          Go to Kylo
        </button>
      </Shell>
    );
  }

  // ── Valid invite ──
  const workspace = info?.workspace_name || "a Kylo workspace";
  const inviter = info?.inviter_name;
  const roleLabel = info?.role_label || "Member";
  const emailMatches = user && info?.email && user.email?.toLowerCase() === info.email.toLowerCase();

  const Header = (
    <>
      <div className="w-16 h-16 rounded-full bg-accent-50 flex items-center justify-center mx-auto mb-5">
        <Users className="w-7 h-7 text-accent-600" />
      </div>
      <h2 className="text-xl font-semibold tracking-tight text-text mb-2">
        Join {workspace}
      </h2>
      <p className="text-sm text-text-muted mb-1">
        {inviter ? <><strong className="text-text">{inviter}</strong> invited you</> : "You've been invited"} to join as a <strong className="text-text">{roleLabel}</strong>.
      </p>
      <p className="text-xs text-text-muted mb-6">{info?.email}</p>
    </>
  );

  // Signed in with the matching account → accept/decline inline.
  if (emailMatches) {
    return (
      <Shell>
        {Header}
        <button onClick={accept} disabled={busy}
          className="w-full bg-text !text-bg font-semibold py-3 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60">
          {busy ? <Loader className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />} Accept invitation
        </button>
        <button onClick={decline} disabled={busy}
          className="w-full mt-3 font-semibold py-3 rounded-xl border border-border text-text hover:bg-surface-sunken transition-all disabled:opacity-60">
          Decline
        </button>
      </Shell>
    );
  }

  // Signed in as the WRONG account.
  if (user && !emailMatches) {
    return (
      <Shell>
        {Header}
        <div className="text-sm text-error-600 bg-error-50 border border-error-500/30 rounded-xl p-3 mb-5">
          You're signed in as <strong>{user.email}</strong>, but this invite was sent to <strong>{info?.email}</strong>. Sign in with that email to accept it.
        </div>
        <button onClick={() => navigate("/login")} className="w-full bg-text !text-bg font-semibold py-3 rounded-xl shadow-md hover:shadow-lg transition-all">
          Switch account
        </button>
        <button onClick={decline} disabled={busy}
          className="w-full mt-3 font-semibold py-3 rounded-xl border border-border text-text hover:bg-surface-sunken transition-all disabled:opacity-60">
          Decline
        </button>
      </Shell>
    );
  }

  // Signed out — route based on whether the email already has an account.
  return (
    <Shell>
      {Header}
      {info?.has_account ? (
        <Link to="/login"
          className="w-full bg-text !text-bg font-semibold py-3 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2">
          <LogIn className="w-4 h-4" /> Sign in to accept
        </Link>
      ) : (
        <Link to={`/signup?invite=${encodeURIComponent(token)}&email=${encodeURIComponent(info?.email || "")}`}
          className="w-full bg-text !text-bg font-semibold py-3 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2">
          <UserPlus className="w-4 h-4" /> Accept & create account
        </Link>
      )}
      <button onClick={decline} disabled={busy}
        className="w-full mt-3 font-semibold py-3 rounded-xl border border-border text-text hover:bg-surface-sunken transition-all disabled:opacity-60">
        Decline invitation
      </button>
      {info?.has_account && (
        <p className="text-xs text-text-muted mt-4">After signing in, reopen this link to finish joining.</p>
      )}
    </Shell>
  );
}
