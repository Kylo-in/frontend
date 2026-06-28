// src/features/chatbots/create/step1/Step1Identity.jsx
//
// Identity owns the bot's internal name and the initial greeting visitors
// see when the widget opens. Display name + avatar + description live in
// Appearance now — they're visual / brand decisions and grouping them with
// the on-brand widget preview keeps the tab single-purposed.
//
// Save model matches the rest of the suite: every change autosaves via
// useChatbotForm (PATCH /chatbot/:id/). The wizard footer adds a Continue
// button that force-flushes before navigating; the edit view relies on
// the TabHeader's SavedIndicator alone.

import React, { useCallback, useContext } from "react";
import { useNavigate, useParams, useOutletContext } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import { TabHeader, TabFooter, TabBody, SectionCard } from "../../_shared";
import {
  useChatbotForm,
  Field,
  Input,
  Textarea,
  Button,
} from "../../_shared/forms";
import { ChatbotContext } from "@/features/layout/CreateChatbotLayout";
import { getChatbotIdentity } from "@/services/chatbotService";

const LIMITS = {
  name:             200,
  initial_greeting: 300,
};

const DEFAULTS = {
  name:             "",
  initial_greeting: "",
};

// The Identity GET endpoint returns more fields than this tab edits — pick
// only the ones we still own here so set() patches stay focused.
const hydrateIdentity = (data) => ({
  name:             data?.name             ?? "",
  initial_greeting: data?.initial_greeting ?? "",
});

// ── Loading skeleton ────────────────────────────────────────────────────
function IdentitySkeleton() {
  const block = (h, w = "100%") => (
    <div style={{
      height: h, width: w, borderRadius: 8,
      background: "linear-gradient(90deg,#F1F5F9 0%,#E2E8F0 50%,#F1F5F9 100%)",
      backgroundSize: "200% 100%",
      animation: "ident-shimmer 1.4s ease-in-out infinite",
    }} />
  );
  return (
    <div>
      <style>{`@keyframes ident-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      <div style={{ marginBottom: 18 }}>{block(28, 240)}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {block(110)}{block(110)}
      </div>
    </div>
  );
}

// ── Main ────────────────────────────────────────────────────────────────
export default function Step1Identity() {
  const navigate = useNavigate();
  const { chatbotId: paramId } = useParams();
  const ctx = useContext(ChatbotContext) || {};
  const chatbotId = paramId || ctx.chatbotId;

  const outletCtx = useOutletContext() || {};
  const onNext    = outletCtx.onNext;

  const {
    form, loading, saving, savedAt, error, fieldErrors,
    set, flushNow,
  } = useChatbotForm(chatbotId, {
    defaults: DEFAULTS,
    loader:   getChatbotIdentity,
    hydrate:  hydrateIdentity,
  });

  // Continue (wizard only) — force pending saves to flush before navigating.
  const handleContinue = useCallback(async () => {
    await flushNow();
    if (onNext) onNext();
    else if (chatbotId) navigate(`/chatbots/${chatbotId}/website`);
  }, [flushNow, onNext, navigate, chatbotId]);

  if (loading) {
    return (
      <>
        <TabHeader title="Identity" subtitle="Loading…" />
        <TabBody><IdentitySkeleton /></TabBody>
      </>
    );
  }

  return (
    <>
      <TabHeader
        title="Identity"
        subtitle="Your agent's internal name and the first message visitors see when the widget opens."
        saving={saving}
        savedAt={savedAt}
        saveError={error}
      />

      <TabBody>
        <SectionCard
          title="Internal name"
          description="Used in your dashboard, analytics, and Slack. Not shown to visitors — visitor-facing branding lives in Appearance."
        >
          <Field
            label="Name"
            hint={`${(form.name || "").length}/${LIMITS.name}`}
            error={fieldErrors.name}
            required
          >
            <Input
              value={form.name}
              onChange={(e) => set("name", e.target.value.slice(0, LIMITS.name))}
              onBlur={() => flushNow()}
              placeholder="e.g. Marketing Concierge — Production"
              invalid={!!fieldErrors.name}
            />
          </Field>
        </SectionCard>

        <SectionCard
          title="Initial greeting"
          description="The first message the assistant sends when a visitor opens the widget."
        >
          <Field
            label="Greeting"
            hint={`${(form.initial_greeting || "").length}/${LIMITS.initial_greeting}`}
            error={fieldErrors.initial_greeting}
          >
            <Textarea
              value={form.initial_greeting}
              onChange={(e) => set("initial_greeting", e.target.value.slice(0, LIMITS.initial_greeting))}
              onBlur={() => flushNow()}
              rows={3}
              placeholder="Hi! I'm here to help with pricing, demos, and product questions. What are you trying to do?"
              invalid={!!fieldErrors.initial_greeting}
            />
          </Field>
        </SectionCard>
      </TabBody>

      {/* Continue is wizard-only. The edit view ends at the SavedIndicator. */}
      {onNext && (
        <TabFooter
          leftActions={savedAt && !saving ? <span>Autosaved.</span> : null}
        >
          <Button
            variant="primary"
            loading={saving}
            rightIcon={ArrowRight}
            onClick={handleContinue}
          >
            {saving ? "Saving…" : "Continue to Knowledge"}
          </Button>
        </TabFooter>
      )}
    </>
  );
}
