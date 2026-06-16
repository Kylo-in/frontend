// src/features/chatbots/create/step4/Step4EmbedWidget.jsx
//
// Deploy tab — where the bot is reachable. The Website widget is the one live
// channel and is always expanded: live toggle, embed token, install snippet
// (HTML / React / Vue / WordPress), and a short install note. Other channels
// (WhatsApp, Instagram & Messenger) sit below as "coming soon" cards.
//
// Theme-aware: structural surfaces/text use the app's CSS variables so the
// page looks right in both light and dark mode.

import React, { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import {
  Globe, MessageCircle, Instagram, Copy, Check, RotateCcw, Info,
} from "lucide-react";

import {
  getEmbedConfig,
  regenerateEmbedToken,
  toggleEmbed,
} from "@/services/chatbotService";
import { toast } from "@/lib/toast";

import { TabHeader, TabBody } from "../../_shared";
import { Button, Toggle } from "../../_shared/forms";

// Inline <code> chip used inside install instructions.
const codeChip = {
  background: "var(--surface-sunk)",
  padding: "1px 6px",
  borderRadius: 5,
  fontSize: "0.9em",
  fontFamily: "monospace",
  color: "var(--ink-700)",
  border: "1px solid var(--hairline)",
};

// Each platform carries its own install hint so the note matches the snippet.
const PLATFORMS = [
  {
    id: "html",
    label: "HTML",
    instructions: (
      <>
        Paste this inside your page's <code style={codeChip}>&lt;head&gt;</code> or
        before the closing <code style={codeChip}>&lt;/body&gt;</code> tag.
      </>
    ),
    code: (url, token) => `<script>
  (function(w,d,s,o,f,js,fjs){
    w['KyloWidget']=o;w[o]=w[o]||function(){(w[o].q=w[o].q||[]).push(arguments)};
    js=d.createElement(s);fjs=d.getElementsByTagName(s)[0];
    js.id=o;js.src=f;js.async=1;fjs.parentNode.insertBefore(js,fjs);
  }(window,document,'script','kylo','${url}'));
  kylo('init',{ token:'${token}' });
</script>`,
  },
  {
    id: "react",
    label: "React",
    instructions: (
      <>
        Save as a component (e.g. <code style={codeChip}>ChatWidget.jsx</code>) and
        render it once near the root of your app.
      </>
    ),
    code: (url, token) => `import { useEffect } from 'react';

export default function ChatWidget() {
  useEffect(() => {
    const s = document.createElement('script');
    s.src = '${url}'; s.async = true;
    s.onload = () => window.kylo('init', { token: '${token}' });
    document.body.appendChild(s);
    return () => document.body.removeChild(s);
  }, []);
  return null;
}`,
  },
  {
    id: "vue",
    label: "Vue",
    instructions: (
      <>
        Call from <code style={codeChip}>onMounted()</code> in a
        {" "}<code style={codeChip}>&lt;script setup&gt;</code> block, or
        {" "}<code style={codeChip}>mounted()</code> in your root component.
      </>
    ),
    code: (url, token) => `export default {
  mounted() {
    const s = document.createElement('script');
    s.src = '${url}'; s.async = true;
    s.onload = () => window.kylo('init', { token: '${token}' });
    document.body.appendChild(s);
  }
}`,
  },
  {
    id: "wordpress",
    label: "WordPress",
    instructions: (
      <>
        Paste in your theme's <code style={codeChip}>footer.php</code>, or use the
        free <strong>"Insert Headers and Footers"</strong> plugin so it survives
        theme updates.
      </>
    ),
    code: (url, token) => `<!-- Paste in footer.php or "Insert Headers and Footers" -->
<script>
  (function(w,d,s,o,f,js,fjs){
    w['KyloWidget']=o;w[o]=w[o]||function(){(w[o].q=w[o].q||[]).push(arguments)};
    js=d.createElement(s);fjs=d.getElementsByTagName(s)[0];
    js.id=o;js.src=f;js.async=1;fjs.parentNode.insertBefore(js,fjs);
  }(window,document,'script','kylo','${url}'));
  kylo('init',{ token:'${token}' });
</script>`,
  },
];

const COMING_SOON = [
  {
    id: "whatsapp",
    name: "WhatsApp",
    Icon: MessageCircle,
    color: "#25D366",
    desc: "Connect a WhatsApp Business number via the Cloud API.",
  },
  {
    id: "meta",
    name: "Instagram & Messenger",
    Icon: Instagram,
    color: "#E1306C",
    desc: "Reply to DMs automatically from Meta inboxes.",
  },
];

// ─── Small shared bits ─────────────────────────────────────────────────────
function Pill({ children, tone }) {
  const tones = {
    green: { bg: "var(--green-50)", fg: "#10B981", bd: "rgba(16,185,129,0.35)" },
    amber: { bg: "var(--amber-50)", fg: "#D97706", bd: "rgba(217,119,6,0.30)" },
  };
  const t = tones[tone] || tones.green;
  return (
    <span style={{
      fontSize: 10.5, fontWeight: 700, padding: "2px 9px", borderRadius: 99,
      background: t.bg, color: t.fg, border: `1px solid ${t.bd}`,
      lineHeight: 1.5, whiteSpace: "nowrap",
    }}>
      {children}
    </span>
  );
}

function DeploySkeleton() {
  const block = (h) => (
    <div style={{
      height: h, borderRadius: 12,
      background: "linear-gradient(90deg,var(--surface-sunk) 0%,var(--hairline) 50%,var(--surface-sunk) 100%)",
      backgroundSize: "200% 100%",
      animation: "dep-shimmer 1.4s ease-in-out infinite",
    }} />
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`@keyframes dep-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      {block(360)}
      {block(90)}
    </div>
  );
}

// ─── Website widget card ───────────────────────────────────────────────────
function WidgetCard({ chatbotId, token, isEnabled, widgetJsUrl, onTokenChanged, onToggle }) {
  const [platform,    setPlatform]    = useState("html");
  const [codeCopied,  setCodeCopied]  = useState(false);
  const [tokenCopied, setTokenCopied] = useState(false);
  const [regenBusy,   setRegenBusy]   = useState(false);
  const [toggleBusy,  setToggleBusy]  = useState(false);

  const platformDef  = PLATFORMS.find(p => p.id === platform);
  const code         = platformDef?.code(widgetJsUrl, token || "YOUR_TOKEN") ?? "";
  const instructions = platformDef?.instructions ?? null;

  const copyToken = () => {
    if (!token) return;
    navigator.clipboard.writeText(token);
    setTokenCopied(true);
    setTimeout(() => setTokenCopied(false), 2000);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const handleRegenerate = async () => {
    if (!window.confirm(
      "Regenerate the embed token? Any site using the current token will stop working until you paste the new snippet."
    )) return;
    setRegenBusy(true);
    try {
      const res = await regenerateEmbedToken(chatbotId);
      const newToken = res?.new_token || res?.embed_token || res?.chatbot?.embed_token;
      if (newToken) {
        onTokenChanged?.(newToken);
        toast.success("Token regenerated. Paste the new snippet on your site.");
      }
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Couldn't regenerate the token.");
    } finally {
      setRegenBusy(false);
    }
  };

  const handleToggle = async (next) => {
    setToggleBusy(true);
    try {
      await toggleEmbed(chatbotId, next);
      onToggle?.(next);
      toast.success(next ? "Widget enabled." : "Widget disabled. Existing embeds will show an unavailable message.");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Couldn't change widget state.");
    } finally {
      setToggleBusy(false);
    }
  };

  const labelStyle = {
    fontSize: 11, fontWeight: 700, color: "var(--ink-500)",
    textTransform: "uppercase", letterSpacing: "0.06em",
  };

  return (
    <div style={{
      background: "var(--surface)",
      border: "1px solid var(--hairline)",
      borderRadius: 16, overflow: "hidden", marginBottom: 20,
    }}>
      {/* Card header */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "18px 20px" }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12, flexShrink: 0,
          background: "var(--accent-50)", border: "1px solid var(--hairline)",
          display: "grid", placeItems: "center",
        }}>
          <Globe size={21} color="var(--accent)" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: "var(--ink-900)" }}>Website widget</span>
            <Pill tone="green">Available</Pill>
          </div>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--ink-500)", lineHeight: 1.5 }}>
            Embed a chat bubble on any website. Works with HTML, React, Vue and WordPress.
          </p>
        </div>
      </div>

      <div style={{ borderTop: "1px solid var(--hairline)" }} />

      {/* Card body */}
      <div style={{ padding: 20 }}>
        {/* Live / paused box */}
        <div style={{
          display: "flex", alignItems: "center", gap: 12,
          padding: "14px 16px", marginBottom: 20, borderRadius: 12,
          background: isEnabled ? "var(--green-50)" : "var(--amber-50)",
          border: `1px solid ${isEnabled ? "rgba(16,185,129,0.35)" : "rgba(217,119,6,0.30)"}`,
        }}>
          <div style={{
            width: 34, height: 34, borderRadius: 9, flexShrink: 0,
            background: isEnabled ? "#10B981" : "#D97706",
            display: "grid", placeItems: "center",
          }}>
            <Check size={18} color="#fff" strokeWidth={3} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)" }}>
              {isEnabled ? "Widget is live" : "Widget is paused"}
            </p>
            <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--ink-600)", lineHeight: 1.5 }}>
              {isEnabled
                ? "Anyone loading a page with the snippet will see your bot."
                : "Embeds will show “This chatbot is currently unavailable” until you flip it back on."}
            </p>
          </div>
          <Toggle
            checked={isEnabled}
            onChange={handleToggle}
            busy={toggleBusy}
            aria-label={isEnabled ? "Disable widget" : "Enable widget"}
          />
        </div>

        {/* Embed token */}
        <div style={{ ...labelStyle, marginBottom: 8 }}>Embed token</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
          <code style={{
            flex: 1, minWidth: 220,
            padding: "10px 12px", borderRadius: 8,
            background: "var(--surface-sunk)", border: "1px solid var(--hairline)",
            fontFamily: "monospace", fontSize: 13, color: "var(--ink-700)",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {token || "—"}
          </code>
          <Button variant="secondary" size="sm" leftIcon={tokenCopied ? Check : Copy} onClick={copyToken}>
            {tokenCopied ? "Copied" : "Copy"}
          </Button>
          <Button variant="secondary" size="sm" leftIcon={RotateCcw} loading={regenBusy} onClick={handleRegenerate}>
            {regenBusy ? "Regenerating…" : "Regenerate"}
          </Button>
        </div>

        {/* Snippet — tab bar + dark code area */}
        <div style={{ border: "1px solid var(--hairline)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "8px 10px", borderBottom: "1px solid var(--hairline)", background: "var(--surface)",
          }}>
            <div style={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
              {PLATFORMS.map(p => {
                const active = platform === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setPlatform(p.id)}
                    style={{
                      padding: "6px 12px", borderRadius: 7, border: "none", cursor: "pointer",
                      fontSize: 12.5, fontWeight: active ? 700 : 600,
                      background: active ? "var(--accent-50)" : "transparent",
                      color: active ? "var(--accent)" : "var(--ink-500)",
                      transition: "background 120ms, color 120ms",
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <button
              onClick={copyCode}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "6px 10px", borderRadius: 7, border: "none", cursor: "pointer",
                fontSize: 12, fontWeight: 600, background: "transparent",
                color: codeCopied ? "#10B981" : "var(--ink-500)",
              }}
            >
              {codeCopied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy code</>}
            </button>
          </div>
          <pre style={{ margin: 0, padding: "16px", background: "#0B1220", overflowX: "auto" }}>
            <code style={{ fontSize: 12.5, fontFamily: "monospace", color: "#E2E8F0", lineHeight: 1.7, whiteSpace: "pre" }}>
              {code}
            </code>
          </pre>
        </div>

        {/* Install note */}
        <div style={{
          marginTop: 14, display: "flex", gap: 10, alignItems: "flex-start",
          padding: "12px 14px", borderRadius: 10,
          background: "var(--surface-sunk)", border: "1px solid var(--hairline)",
        }}>
          <Info size={15} color="var(--ink-400)" style={{ flexShrink: 0, marginTop: 1 }} />
          <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-600)", lineHeight: 1.6 }}>
            {instructions} Changes to the bot apply instantly — no re-deploy needed.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Coming-soon channel card ──────────────────────────────────────────────
function ComingSoonCard({ name, Icon, color, desc }) {
  return (
    <div style={{
      background: "var(--surface)", border: "1px solid var(--hairline)",
      borderRadius: 14, padding: "16px 18px",
      display: "flex", gap: 12, alignItems: "flex-start",
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: 10, flexShrink: 0,
        background: `${color}1A`, display: "grid", placeItems: "center",
      }}>
        <Icon size={20} color={color} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--ink-900)" }}>{name}</span>
          <Pill tone="amber">Coming soon</Pill>
        </div>
        <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "var(--ink-500)", lineHeight: 1.5 }}>
          {desc}
        </p>
      </div>
    </div>
  );
}

// ─── Main ──────────────────────────────────────────────────────────────────
export default function Step4EmbedWidget() {
  const { chatbotId } = useParams();

  const [token,     setToken]     = useState(null);
  const [isEnabled, setIsEnabled] = useState(true);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);

  const apiBase     = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1").replace(/\/$/, "");
  const widgetJsUrl = `${apiBase}/chatbots/widget/v1/widget.js`;

  const fetchData = useCallback(async () => {
    if (!chatbotId) return;
    setLoading(true);
    try {
      const data = await getEmbedConfig(chatbotId);
      setToken(data?.chatbot?.embed_token ?? null);
      setIsEnabled(!!data?.chatbot?.is_embed_enabled);
      setError(null);
    } catch (err) {
      const msg = err?.response?.data?.detail
        || err?.response?.data?.error
        || "Couldn't load deploy settings.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [chatbotId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <>
      <TabHeader
        title="Deploy"
        subtitle="Where your bot is reachable. Copy the snippet, paste it on your site, and toggle the widget live."
        saveError={error}
      />

      <TabBody wide>
        {loading ? (
          <DeploySkeleton />
        ) : (
          <>
            <WidgetCard
              chatbotId={chatbotId}
              token={token}
              isEnabled={isEnabled}
              widgetJsUrl={widgetJsUrl}
              onTokenChanged={(t) => setToken(t)}
              onToggle={(next) => setIsEnabled(next)}
            />

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 16,
            }}>
              {COMING_SOON.map(ch => (
                <ComingSoonCard key={ch.id} {...ch} />
              ))}
            </div>
          </>
        )}
      </TabBody>
    </>
  );
}
