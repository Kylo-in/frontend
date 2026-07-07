// src/features/chatbots/create/step4/Step4EmbedWidget.jsx
//
// Deploy tab — a multi-channel hub. Each channel runs the SAME agent (behaviour
// + knowledge). Website is the embed widget; Messenger / Instagram connect via
// Facebook Login (gated on the Meta app being configured server-side). WhatsApp
// connects with manual Cloud API credentials (Embedded Signup later).
//
// The full embed experience (live toggle, token, install snippet) lives in a
// modal opened from the Website card's Manage / Snippet actions.

import React, { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { API_BASE_URL } from "@/config/api";
import {
  Globe, Copy, Check, RotateCcw, Info, X, Code2, Settings2, Plus, Link2Off, Lock,
  Mail, ShoppingBag, Slack, Send,
} from "lucide-react";
import { MessengerIcon, InstagramIcon, WhatsAppIcon } from "@/components/ui/BrandIcons";

import {
  getEmbedConfig, regenerateEmbedToken, toggleEmbed, getChatbotById,
} from "@/services/chatbotService";
import {
  getMetaAppConfig, listMetaPages, connectMetaPage, connectWhatsApp, listChannels, disconnectChannel,
} from "@/services/channelsService";
import { toast } from "@/lib/toast";
import { confirm } from "@/lib/confirm";

import { TabHeader, TabBody } from "../../_shared";
import { Button, Toggle } from "../../_shared/forms";

// ── Facebook JS SDK loader + login ─────────────────────────────────────────
const FB_SCOPE = "pages_show_list,pages_messaging,pages_manage_metadata,business_management,instagram_basic,instagram_manage_messages";
let _fbReady = null;

function loadFb(appId, version) {
  if (_fbReady) return _fbReady;
  _fbReady = new Promise((resolve, reject) => {
    if (window.FB) { resolve(window.FB); return; }
    window.fbAsyncInit = function () {
      try { window.FB.init({ appId, cookie: true, xfbml: false, version: version || "v21.0" }); resolve(window.FB); }
      catch (e) { reject(e); }
    };
    const s = document.createElement("script");
    s.src = "https://connect.facebook.net/en_US/sdk.js";
    s.async = true; s.defer = true; s.crossOrigin = "anonymous";
    s.onerror = () => { _fbReady = null; reject(new Error("Couldn't load the Facebook SDK.")); };
    document.body.appendChild(s);
  });
  return _fbReady;
}

function fbLogin(FB) {
  return new Promise((resolve, reject) => {
    FB.login((resp) => {
      if (resp && resp.authResponse && resp.authResponse.accessToken) resolve(resp.authResponse.accessToken);
      else reject(new Error("Facebook login was cancelled."));
    }, { scope: FB_SCOPE });
  });
}

const codeChip = {
  background: "var(--surface-sunk)", padding: "1px 6px", borderRadius: 5,
  fontSize: "0.9em", fontFamily: "monospace", color: "var(--ink-700)", border: "1px solid var(--hairline)",
};

// One static loader file per token: <script src="…/embed/<token>.js" async></script>.
// The token rides in the URL and the loader self-initialises, so every snippet is a
// single line. Derive the API origin from the widget URL we already have.
const embedSrc = (url, token) => {
  let origin = "";
  try { origin = new URL(url).origin; } catch (e) { origin = ""; }
  return `${origin}/embed/${token}.js`;
};

const PLATFORMS = [
  { id: "html", label: "HTML",
    instructions: (<>Paste this inside your page's <code style={codeChip}>&lt;head&gt;</code> or before <code style={codeChip}>&lt;/body&gt;</code>.</>),
    code: (url, token) => `<script src="${embedSrc(url, token)}" async></script>` },
  { id: "react", label: "React",
    instructions: (<>Save as a component and render it once near your app root.</>),
    code: (url, token) => `import { useEffect } from 'react';

export default function ChatWidget() {
  useEffect(() => {
    const s = document.createElement('script');
    s.src = '${embedSrc(url, token)}';
    s.async = true;
    document.body.appendChild(s);
    return () => document.body.removeChild(s);
  }, []);
  return null;
}` },
  { id: "vue", label: "Vue",
    instructions: (<>Call from <code style={codeChip}>onMounted()</code> in a <code style={codeChip}>&lt;script setup&gt;</code> block.</>),
    code: (url, token) => `export default {
  mounted() {
    const s = document.createElement('script');
    s.src = '${embedSrc(url, token)}';
    s.async = true;
    document.body.appendChild(s);
  }
}` },
  { id: "wordpress", label: "WordPress",
    instructions: (<>Paste in your theme's <code style={codeChip}>footer.php</code> or the "Insert Headers and Footers" plugin.</>),
    code: (url, token) => `<!-- footer.php or "Insert Headers and Footers" -->
<script src="${embedSrc(url, token)}" async></script>` },
];

// ── Shared bits ───────────────────────────────────────────────────────────
function Pill({ children, tone }) {
  const tones = {
    green: { bg: "var(--green-50)", fg: "#10B981", dot: "#10B981" },
    gray:  { bg: "var(--surface-sunk)", fg: "var(--ink-500)", dot: "var(--ink-400)" },
  };
  const t = tones[tone] || tones.gray;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10.5, fontWeight: 700, padding: "3px 9px", borderRadius: 99, background: t.bg, color: t.fg, border: "1px solid var(--hairline-2)", whiteSpace: "nowrap" }}>
      <span style={{ width: 6, height: 6, borderRadius: 99, background: t.dot }} />
      {children}
    </span>
  );
}

function IconTile({ Icon, color, bg }) {
  return (
    <div style={{ width: 44, height: 44, borderRadius: 12, flexShrink: 0, background: bg, border: "1px solid var(--hairline)", display: "grid", placeItems: "center" }}>
      <Icon size={21} color={color} />
    </div>
  );
}

function DeploySkeleton() {
  const block = (h) => (<div style={{ height: h, borderRadius: 14, background: "linear-gradient(90deg,var(--surface-sunk) 0%,var(--hairline) 50%,var(--surface-sunk) 100%)", backgroundSize: "200% 100%", animation: "dep-shimmer 1.4s ease-in-out infinite" }} />);
  return (
    <div>
      <style>{`@keyframes dep-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))", gap: 16 }}>{block(180)}{block(180)}{block(180)}{block(180)}</div>
    </div>
  );
}

function AppReviewBanner({ onClose }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "14px 16px", marginBottom: 18, borderRadius: 12, background: "var(--accent-50)", border: "1px solid var(--hairline)" }}>
      <Info size={17} color="var(--accent)" style={{ flexShrink: 0, marginTop: 1 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "var(--ink-900)" }}>App review pending</p>
        <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--ink-600)", lineHeight: 1.5 }}>
          Your agent already replies for you and anyone you add as a tester while Meta reviews the Kylo app.{" "}
          <button onClick={() => toast.info("Tester management is coming soon.")} style={{ background: "none", border: "none", padding: 0, cursor: "pointer", color: "var(--accent)", fontWeight: 600, fontSize: 12.5 }}>Add testers</button>
        </p>
      </div>
      <button onClick={onClose} aria-label="Dismiss" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-400)", padding: 2 }}><X size={16} /></button>
    </div>
  );
}

function WebsiteCard({ connected, domain, onManage, onSnippet }) {
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--hairline)", borderRadius: 16, padding: 18 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <IconTile Icon={Globe} color="var(--accent)" bg="var(--accent-50)" />
        <div style={{ flex: 1, minWidth: 0 }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)" }}>Website</span>
          <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--ink-500)" }}>Embeddable chat widget</p>
        </div>
        <Pill tone={connected ? "green" : "gray"}>{connected ? "Connected" : "Paused"}</Pill>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "14px 0", padding: "9px 12px", borderRadius: 10, background: "var(--surface-sunk)", border: "1px solid var(--hairline)", fontSize: 12.5, color: "var(--ink-600)" }}>
        <Globe size={14} color="var(--ink-400)" style={{ flexShrink: 0 }} />
        {connected ? <span>Live on <strong style={{ color: "var(--ink-900)" }}>{domain || "your website"}</strong></span> : <span>Paused — embeds show an unavailable message.</span>}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <Button variant="secondary" leftIcon={Settings2} onClick={onManage} style={{ flex: 1, justifyContent: "center" }}>Manage</Button>
        <Button variant="secondary" leftIcon={Code2} onClick={onSnippet} style={{ justifyContent: "center" }}>Snippet</Button>
      </div>
    </div>
  );
}

function ChannelCard({ Icon, color, bg, name, sub, desc, connection, connecting, onConnect, onDisconnect }) {
  const connected = !!connection;
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--hairline)", borderRadius: 16, padding: 18, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <IconTile Icon={Icon} color={color} bg={bg} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)" }}>{name}</span>
          <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--ink-500)" }}>{sub}</p>
        </div>
        <Pill tone={connected ? "green" : "gray"}>{connected ? "Connected" : "Not connected"}</Pill>
      </div>
      {connected ? (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "14px 0", padding: "9px 12px", borderRadius: 10, background: "var(--surface-sunk)", border: "1px solid var(--hairline)", fontSize: 12.5, color: "var(--ink-600)" }}>
            <Icon size={14} color={color} style={{ flexShrink: 0 }} />
            <span>Connected as <strong style={{ color: "var(--ink-900)" }}>{connection.name || connection.external_id}</strong></span>
          </div>
          <Button variant="secondary" leftIcon={Link2Off} onClick={onDisconnect} style={{ width: "100%", justifyContent: "center" }}>Disconnect</Button>
        </>
      ) : (
        <>
          <p style={{ margin: "12px 0 16px", fontSize: 12.5, color: "var(--ink-600)", lineHeight: 1.5, flex: 1 }}>{desc}</p>
          <Button variant="primary" leftIcon={Plus} loading={connecting} onClick={onConnect} style={{ width: "100%", justifyContent: "center" }}>Connect</Button>
        </>
      )}
    </div>
  );
}

function ComingSoonCard({ Icon, color, bg, name, sub }) {
  return (
    <div style={{ border: "1px dashed var(--hairline-2)", borderRadius: 16, padding: 18, display: "flex", alignItems: "center", gap: 12, opacity: 0.9 }}>
      <IconTile Icon={Icon} color={color} bg={bg} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: "var(--ink-900)" }}>{name}</span>
        <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--ink-500)" }}>{sub}</p>
      </div>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 700, color: "var(--ink-500)", background: "var(--surface-sunk)", border: "1px solid var(--hairline)", borderRadius: 100, padding: "5px 11px", whiteSpace: "nowrap" }}>
        <Lock size={12} /> Coming soon
      </span>
    </div>
  );
}

// ── Page picker (after Facebook login) ─────────────────────────────────────
function PagePickerModal({ platform, pages, busyId, onPick, onClose }) {
  const igOnly = platform === "instagram";
  return (
    <div onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "8vh 16px", overflowY: "auto" }}>
      <div style={{ width: "100%", maxWidth: 460, background: "var(--surface)", borderRadius: 16, overflow: "hidden", boxShadow: "var(--shadow-lg, 0 12px 40px rgba(0,0,0,0.25))" }}>
        <div style={{ display: "flex", alignItems: "center", padding: "16px 20px", borderBottom: "1px solid var(--hairline)" }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)", flex: 1 }}>Choose a {igOnly ? "page with Instagram" : "Facebook Page"}</span>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-400)" }}><X size={20} /></button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8, maxHeight: "50vh", overflowY: "auto" }}>
          {pages.map((p) => {
            const disabled = igOnly && !p.instagram;
            return (
              <button key={p.id} disabled={disabled || !!busyId} onClick={() => onPick(p)} style={{ textAlign: "left", display: "flex", alignItems: "center", gap: 10, padding: "11px 12px", borderRadius: 10, border: "1px solid var(--hairline-2)", background: "var(--surface)", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--ink-900)" }}>{p.name}</div>
                  <div style={{ fontSize: 11.5, color: "var(--ink-500)" }}>
                    {igOnly ? (p.instagram ? `@${p.instagram_username || "instagram"}` : "No Instagram account linked") : (p.instagram ? "Instagram linked" : "Messenger")}
                  </div>
                </div>
                {busyId === p.id ? <span style={{ fontSize: 12, color: "var(--ink-500)" }}>Connecting…</span> : <Plus size={16} color="var(--accent)" />}
              </button>
            );
          })}
          {pages.length === 0 && <p style={{ fontSize: 13, color: "var(--ink-500)", padding: 8 }}>No Pages found on your account.</p>}
        </div>
      </div>
    </div>
  );
}

// ── WhatsApp connect (manual credentials v1) ────────────────────────────────
function WhatsAppConnectModal({ chatbotId, onConnected, onClose }) {
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [wabaId, setWabaId] = useState("");
  const [busy, setBusy] = useState(false);

  const inputStyle = {
    width: "100%", padding: "10px 12px", borderRadius: 8, fontSize: 13,
    border: "1px solid var(--hairline)", background: "var(--surface-sunk)",
    color: "var(--ink-900)", fontFamily: "monospace", boxSizing: "border-box",
  };
  const labelStyle = {
    fontSize: 11, fontWeight: 700, color: "var(--ink-500)",
    textTransform: "uppercase", letterSpacing: "0.06em",
    display: "block", marginBottom: 6,
  };

  const submit = async () => {
    if (!phoneNumberId.trim() || !accessToken.trim()) {
      toast.error("Phone Number ID and access token are required.");
      return;
    }
    setBusy(true);
    try {
      const res = await connectWhatsApp({
        chatbotId, phoneNumberId: phoneNumberId.trim(),
        accessToken: accessToken.trim(), wabaId: wabaId.trim(),
      });
      toast.success(`WhatsApp connected: ${res?.connected?.[0]?.name || "number verified"}.`);
      if (wabaId.trim() && res?.waba_subscribed === false) {
        toast.info("Connected, but webhook subscription failed — check the WABA ID or subscribe the app manually in the Meta dashboard.");
      }
      onConnected?.();
      onClose();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't connect WhatsApp.");
    } finally { setBusy(false); }
  };

  return (
    <div onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "8vh 16px", overflowY: "auto" }}>
      <div style={{ width: "100%", maxWidth: 520, background: "var(--surface)", borderRadius: 16, overflow: "hidden", boxShadow: "var(--shadow-lg, 0 12px 40px rgba(0,0,0,0.25))" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 20px", borderBottom: "1px solid var(--hairline)" }}>
          <WhatsAppIcon size={18} color="#25D366" />
          <span style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)", flex: 1 }}>Connect WhatsApp</span>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-400)", padding: 2 }}><X size={20} /></button>
        </div>

        <div style={{ padding: 20 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "12px 14px", marginBottom: 18, borderRadius: 10, background: "var(--surface-sunk)", border: "1px solid var(--hairline)" }}>
            <Info size={15} color="var(--ink-400)" style={{ flexShrink: 0, marginTop: 1 }} />
            <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-600)", lineHeight: 1.6 }}>
              From <strong>Meta for Developers → your app → WhatsApp → API Setup</strong>, copy the
              Phone Number ID and a permanent access token. The WhatsApp Business Account ID
              (recommended) lets us subscribe your number's webhooks automatically. Your token is
              stored encrypted.
            </p>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={labelStyle}>Phone Number ID *</label>
            <input value={phoneNumberId} onChange={(e) => setPhoneNumberId(e.target.value)} placeholder="e.g. 123456789012345" style={inputStyle} />
          </div>
          <div style={{ marginBottom: 14 }}>
            <label style={labelStyle}>Access token *</label>
            <input value={accessToken} onChange={(e) => setAccessToken(e.target.value)} placeholder="EAAG…" type="password" style={inputStyle} />
          </div>
          <div style={{ marginBottom: 20 }}>
            <label style={labelStyle}>WhatsApp Business Account ID (recommended)</label>
            <input value={wabaId} onChange={(e) => setWabaId(e.target.value)} placeholder="e.g. 987654321098765" style={inputStyle} />
          </div>

          <Button variant="primary" leftIcon={Plus} loading={busy} onClick={submit} style={{ width: "100%", justifyContent: "center" }}>
            {busy ? "Verifying with Meta…" : "Verify & connect"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function EmbedModal({ chatbotId, token, isEnabled, widgetJsUrl, onTokenChanged, onToggle, onClose }) {
  return (
    <div onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px 16px", overflowY: "auto" }}>
      <div style={{ width: "100%", maxWidth: 640, margin: "auto", background: "var(--surface)", borderRadius: 16, overflow: "hidden", boxShadow: "var(--shadow-lg, 0 12px 40px rgba(0,0,0,0.25))" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 20px", borderBottom: "1px solid var(--hairline)" }}>
          <Globe size={18} color="var(--accent)" />
          <span style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)", flex: 1 }}>Website widget</span>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-400)", padding: 2 }}><X size={20} /></button>
        </div>
        <WidgetBody chatbotId={chatbotId} token={token} isEnabled={isEnabled} widgetJsUrl={widgetJsUrl} onTokenChanged={onTokenChanged} onToggle={onToggle} />
      </div>
    </div>
  );
}

function WidgetBody({ chatbotId, token, isEnabled, widgetJsUrl, onTokenChanged, onToggle }) {
  const [platform, setPlatform] = useState("html");
  const [codeCopied, setCodeCopied] = useState(false);
  const [tokenCopied, setTokenCopied] = useState(false);
  const [regenBusy, setRegenBusy] = useState(false);
  const [toggleBusy, setToggleBusy] = useState(false);

  const platformDef = PLATFORMS.find((p) => p.id === platform);
  const code = platformDef?.code(widgetJsUrl, token || "YOUR_TOKEN") ?? "";

  const copyToken = () => { if (!token) return; navigator.clipboard.writeText(token); setTokenCopied(true); setTimeout(() => setTokenCopied(false), 2000); };
  const copyCode = () => { navigator.clipboard.writeText(code); setCodeCopied(true); setTimeout(() => setCodeCopied(false), 2000); };

  const handleRegenerate = async () => {
    if (!(await confirm({
      title: "Regenerate embed token?",
      message: "Any site using the current token will stop working until you paste the new snippet.",
      confirmLabel: "Regenerate",
    }))) return;
    setRegenBusy(true);
    try {
      const res = await regenerateEmbedToken(chatbotId);
      const newToken = res?.new_token || res?.embed_token || res?.chatbot?.embed_token;
      if (newToken) { onTokenChanged?.(newToken); toast.success("Token regenerated. Paste the new snippet on your site."); }
    } catch (err) { toast.error(err?.response?.data?.detail || "Couldn't regenerate the token."); }
    finally { setRegenBusy(false); }
  };

  const handleToggle = async (next) => {
    setToggleBusy(true);
    try { await toggleEmbed(chatbotId, next); onToggle?.(next); toast.success(next ? "Widget enabled." : "Widget disabled."); }
    catch (err) { toast.error(err?.response?.data?.detail || "Couldn't change widget state."); }
    finally { setToggleBusy(false); }
  };

  const labelStyle = { fontSize: 11, fontWeight: 700, color: "var(--ink-500)", textTransform: "uppercase", letterSpacing: "0.06em" };

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", marginBottom: 20, borderRadius: 12, background: isEnabled ? "var(--green-50)" : "var(--amber-50)", border: `1px solid ${isEnabled ? "rgba(16,185,129,0.35)" : "rgba(217,119,6,0.30)"}` }}>
        <div style={{ width: 34, height: 34, borderRadius: 9, flexShrink: 0, background: isEnabled ? "#10B981" : "#D97706", display: "grid", placeItems: "center" }}><Check size={18} color="#fff" strokeWidth={3} /></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)" }}>{isEnabled ? "Widget is live" : "Widget is paused"}</p>
          <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--ink-600)", lineHeight: 1.5 }}>{isEnabled ? "Anyone loading a page with the snippet sees your agent." : "Embeds show “unavailable” until you flip it back on."}</p>
        </div>
        <Toggle checked={isEnabled} onChange={handleToggle} busy={toggleBusy} aria-label={isEnabled ? "Disable widget" : "Enable widget"} />
      </div>

      <div style={{ ...labelStyle, marginBottom: 8 }}>Embed token</div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        <code style={{ flex: 1, minWidth: 220, padding: "10px 12px", borderRadius: 8, background: "var(--surface-sunk)", border: "1px solid var(--hairline)", fontFamily: "monospace", fontSize: 13, color: "var(--ink-700)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{token || "—"}</code>
        <Button variant="secondary" size="sm" leftIcon={tokenCopied ? Check : Copy} onClick={copyToken}>{tokenCopied ? "Copied" : "Copy"}</Button>
        <Button variant="secondary" size="sm" leftIcon={RotateCcw} loading={regenBusy} onClick={handleRegenerate}>{regenBusy ? "Regenerating…" : "Regenerate"}</Button>
      </div>

      <div style={{ border: "1px solid var(--hairline)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px", borderBottom: "1px solid var(--hairline)", background: "var(--surface)" }}>
          <div style={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
            {PLATFORMS.map((p) => {
              const active = platform === p.id;
              return <button key={p.id} onClick={() => setPlatform(p.id)} style={{ padding: "6px 12px", borderRadius: 7, border: "none", cursor: "pointer", fontSize: 12.5, fontWeight: active ? 700 : 600, background: active ? "var(--accent-50)" : "transparent", color: active ? "var(--accent)" : "var(--ink-500)" }}>{p.label}</button>;
            })}
          </div>
          <button onClick={copyCode} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 7, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, background: "transparent", color: codeCopied ? "#10B981" : "var(--ink-500)" }}>{codeCopied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy code</>}</button>
        </div>
        <pre style={{ margin: 0, padding: 16, background: "#0B1220", overflowX: "auto" }}><code style={{ fontSize: 12.5, fontFamily: "monospace", color: "#E2E8F0", lineHeight: 1.7, whiteSpace: "pre" }}>{code}</code></pre>
      </div>

      <div style={{ marginTop: 14, display: "flex", gap: 10, alignItems: "flex-start", padding: "12px 14px", borderRadius: 10, background: "var(--surface-sunk)", border: "1px solid var(--hairline)" }}>
        <Info size={15} color="var(--ink-400)" style={{ flexShrink: 0, marginTop: 1 }} />
        <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-600)", lineHeight: 1.6 }}>{platformDef?.instructions} Changes to the agent apply instantly — no re-deploy needed.</p>
      </div>
    </div>
  );
}

function deriveDomain(sources) {
  if (!Array.isArray(sources)) return null;
  for (const s of sources) {
    const hay = `${s?.title || ""} ${s?.url || s?.website_url || s?.source_url || ""}`;
    const m = hay.match(/https?:\/\/([^/\s)]+)/i);
    if (m) return m[1].replace(/^www\./, "");
  }
  return null;
}

// ── Main ──────────────────────────────────────────────────────────────────
export default function Step4EmbedWidget() {
  const { chatbotId } = useParams();

  const [token, setToken] = useState(null);
  const [isEnabled, setIsEnabled] = useState(true);
  const [name, setName] = useState("");
  const [domain, setDomain] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [bannerOff, setBannerOff] = useState(false);

  const [appConfig, setAppConfig] = useState(null);
  const [channels, setChannels] = useState([]);
  const [connecting, setConnecting] = useState(null);   // platform being connected
  const [picker, setPicker] = useState(null);           // { platform, pages }
  const [pickBusy, setPickBusy] = useState(null);
  const [waModalOpen, setWaModalOpen] = useState(false);

  const widgetJsUrl = `${API_BASE_URL}/chatbots/widget/v1/widget.js`;

  const refetchChannels = useCallback(async () => {
    try { const d = await listChannels(chatbotId); setChannels(d?.channels || []); } catch { /* noop */ }
  }, [chatbotId]);

  const fetchData = useCallback(async () => {
    if (!chatbotId) return;
    setLoading(true);
    try {
      const [embed, bot, cfg, ch] = await Promise.all([
        getEmbedConfig(chatbotId),
        getChatbotById(chatbotId).catch(() => null),
        getMetaAppConfig().catch(() => ({ configured: false })),
        listChannels(chatbotId).catch(() => ({ channels: [] })),
      ]);
      setToken(embed?.chatbot?.embed_token ?? null);
      setIsEnabled(!!embed?.chatbot?.is_embed_enabled);
      if (bot) { setName(bot.name || ""); setDomain(deriveDomain(bot.knowledge_sources)); }
      setAppConfig(cfg || { configured: false });
      setChannels(ch?.channels || []);
      setError(null);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.response?.data?.error || "Couldn't load deploy settings.");
    } finally { setLoading(false); }
  }, [chatbotId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const connFor = (platform) => channels.find((c) => c.platform === platform) || null;

  const handleConnect = async (platform) => {
    if (!appConfig?.configured) {
      toast.info("Connect your Meta app first — set META_APP_ID / META_APP_SECRET in the backend .env (see META_SETUP.md).");
      return;
    }
    setConnecting(platform);
    try {
      const FB = await loadFb(appConfig.app_id, appConfig.graph_version);
      const userToken = await fbLogin(FB);
      const { pages } = await listMetaPages(userToken);
      if (!pages || !pages.length) { toast.error("No Facebook Pages found on your account."); return; }
      setPicker({ platform, pages });
    } catch (e) {
      toast.error(e?.message || "Couldn't start the connection.");
    } finally { setConnecting(null); }
  };

  const handlePick = async (page) => {
    const platform = picker.platform;
    setPickBusy(page.id);
    try {
      await connectMetaPage({ chatbotId, pageId: page.id, platforms: [platform] });
      toast.success(`${platform === "instagram" ? "Instagram" : "Messenger"} connected.`);
      setPicker(null);
      refetchChannels();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't connect that page.");
    } finally { setPickBusy(null); }
  };

  const handleDisconnect = async (conn) => {
    if (!(await confirm({
      title: `Disconnect ${conn.platform}?`,
      message: "The channel stops receiving messages until you reconnect it.",
      confirmLabel: "Disconnect",
    }))) return;
    try { await disconnectChannel(conn.id); toast.success("Disconnected."); refetchChannels(); }
    catch { toast.error("Couldn't disconnect."); }
  };

  return (
    <>
      <TabHeader title="Deploy" subtitle={`Choose where ${name || "your agent"} answers. Each channel uses this agent's behaviour and knowledge.`} saveError={error} />

      <TabBody wide>
        {loading ? <DeploySkeleton /> : (
          <>
            {!bannerOff && <AppReviewBanner onClose={() => setBannerOff(true)} />}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))", gap: 16 }}>
              <WebsiteCard connected={isEnabled} domain={domain} onManage={() => setModalOpen(true)} onSnippet={() => setModalOpen(true)} />

              <ChannelCard
                Icon={MessengerIcon} color="#0084FF" bg="rgba(0,132,255,0.10)"
                name="Messenger" sub="Facebook Page inbox"
                desc="Reply to Facebook Page messages automatically, with handoff to your team when needed."
                connection={connFor("messenger")} connecting={connecting === "messenger"}
                onConnect={() => handleConnect("messenger")} onDisconnect={() => handleDisconnect(connFor("messenger"))}
              />

              {appConfig?.instagram_enabled ? (
                <ChannelCard
                  Icon={InstagramIcon} color="#E1306C" bg="rgba(225,48,108,0.10)"
                  name="Instagram" sub="Direct messages"
                  desc="Answer Instagram DMs automatically. Requires a Business or Creator account."
                  connection={connFor("instagram")} connecting={connecting === "instagram"}
                  onConnect={() => handleConnect("instagram")} onDisconnect={() => handleDisconnect(connFor("instagram"))}
                />
              ) : (
                <ComingSoonCard Icon={InstagramIcon} color="#E1306C" bg="rgba(225,48,108,0.10)" name="Instagram" sub="Direct messages" />
              )}

              <ChannelCard
                Icon={WhatsAppIcon} color="#25D366" bg="rgba(37,211,102,0.10)"
                name="WhatsApp" sub="Business number"
                desc="Answer WhatsApp messages automatically — the visitor's verified phone number is captured with every lead."
                connection={connFor("whatsapp")} connecting={false}
                onConnect={() => {
                  if (!appConfig?.configured) {
                    toast.info("Connect your Meta app first — set META_APP_ID / META_APP_SECRET in the backend .env (see META_SETUP.md).");
                    return;
                  }
                  setWaModalOpen(true);
                }}
                onDisconnect={() => handleDisconnect(connFor("whatsapp"))}
              />
              <ComingSoonCard Icon={ShoppingBag} color="#5E8E3E" bg="rgba(149,191,71,0.14)" name="Shopify" sub="Chat on your storefront" />
              <ComingSoonCard Icon={Mail} color="#2563EB" bg="rgba(37,99,235,0.10)" name="Email" sub="Answer support emails" />
              <ComingSoonCard Icon={Slack} color="#611F69" bg="rgba(97,31,105,0.10)" name="Slack" sub="Reply in your workspace" />
              <ComingSoonCard Icon={Send} color="#229ED9" bg="rgba(34,158,217,0.10)" name="Telegram" sub="Connect your Telegram bot" />
            </div>
          </>
        )}
      </TabBody>

      {modalOpen && (
        <EmbedModal chatbotId={chatbotId} token={token} isEnabled={isEnabled} widgetJsUrl={widgetJsUrl} onTokenChanged={setToken} onToggle={setIsEnabled} onClose={() => setModalOpen(false)} />
      )}

      {picker && (
        <PagePickerModal platform={picker.platform} pages={picker.pages} busyId={pickBusy} onPick={handlePick} onClose={() => setPicker(null)} />
      )}

      {waModalOpen && (
        <WhatsAppConnectModal chatbotId={chatbotId} onConnected={refetchChannels} onClose={() => setWaModalOpen(false)} />
      )}
    </>
  );
}
