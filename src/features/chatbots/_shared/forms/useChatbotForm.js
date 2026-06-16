// src/features/chatbots/_shared/forms/useChatbotForm.js
//
// Generic autosave form hook for any chatbot edit tab. Loads on mount,
// debounces field-level patches, tracks dirty / saving / savedAt / error
// state, and surfaces DRF field errors. Consumers just bind to the
// returned {form, set, flushNow, ...}.
//
//   const { form, set, flushNow, saving, savedAt, error, fieldErrors } =
//     useChatbotForm(chatbotId, {
//       defaults: { personality: "professional", temperature: 0.7, ... },
//       hydrate:  (data) => ({ personality: data.personality, ... }),
//     });
//
// Why one hook for every tab:
//   - Save + dirty + error must always agree. Splitting them across local
//     useState in each tab is how the "Saved" pill goes stale.
//   - Every tab on the chatbot edit screen patches the same endpoint
//     (`PATCH /chatbots/chatbot/:id/`), so there is exactly one network
//     contract to maintain.

import { useCallback, useEffect, useRef, useState } from "react";
import { getChatbotById, updateChatbot } from "@/services/chatbotService";

const DEFAULT_DEBOUNCE_MS = 700;

const identity = (x) => x;

export default function useChatbotForm(chatbotId, {
  defaults,
  loader   = getChatbotById,
  hydrate  = identity,
  saver    = updateChatbot,
  debounceMs = DEFAULT_DEBOUNCE_MS,
} = {}) {
  const [form,     setForm]     = useState(defaults || {});
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [savedAt,  setSavedAt]  = useState(null);
  const [error,    setError]    = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  // Pending queue: field → value waiting to be flushed. Held in a ref so
  // the debounce timer's closure always sees the latest patch.
  const pending = useRef({});
  const timer   = useRef(null);

  // Snapshot of what's on the server. Used to compute "dirty" without
  // requiring callers to manage it.
  const serverSnapshot = useRef(defaults || {});

  // ── Initial load ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!chatbotId) { setLoading(false); return; }
    let alive = true;
    setLoading(true);
    setError(null);
    Promise.resolve()
      .then(() => loader(chatbotId))
      .then((data) => {
        if (!alive) return;
        const next = { ...(defaults || {}), ...hydrate(data) };
        setForm(next);
        serverSnapshot.current = next;
      })
      .catch((err) => {
        if (!alive) return;
        setError(err?.response?.data?.detail || "Couldn't load this tab.");
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // We intentionally ignore `defaults` / `hydrate` / `loader` changes:
    // they are typically inline-defined objects/functions, and re-running
    // the load on each render would thrash the form. If a caller really
    // needs to re-fetch, they can re-mount with a new chatbotId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatbotId]);

  // ── Flush queued patch to backend ─────────────────────────────────────
  const flush = useCallback(async () => {
    if (!chatbotId) return;
    const patch = pending.current;
    if (!patch || Object.keys(patch).length === 0) return;
    pending.current = {};
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const updated = await saver(chatbotId, patch);
      // Update both visible form and server snapshot from the response.
      setForm((prev) => {
        const merged = { ...prev };
        for (const k of Object.keys(patch)) {
          if (updated && k in updated) merged[k] = updated[k];
        }
        serverSnapshot.current = { ...serverSnapshot.current, ...merged };
        return merged;
      });
      setSavedAt(new Date().toISOString());
    } catch (err) {
      const data = err?.response?.data;
      // Re-queue the patch so a follow-up edit retries it.
      pending.current = { ...patch, ...pending.current };
      if (data && typeof data === "object" && !Array.isArray(data)) {
        const fe = {};
        for (const [k, v] of Object.entries(data)) {
          if (k === "detail" || k === "message") continue;
          fe[k] = Array.isArray(v) ? v[0] : String(v);
        }
        if (Object.keys(fe).length) setFieldErrors(fe);
      }
      setError(data?.detail || data?.message || "Couldn't save changes.");
    } finally {
      setSaving(false);
    }
  }, [chatbotId, saver]);

  // Cancel any pending timer on unmount.
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // ── set(key, value) — updates state immediately, debounces the save ──
  const set = useCallback((key, value) => {
    setForm((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }));
    pending.current = { ...pending.current, [key]: value };
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { flush(); }, debounceMs);
  }, [flush, debounceMs]);

  // ── Force a flush now (Continue button, blur of critical fields) ─────
  const flushNow = useCallback(async () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    await flush();
  }, [flush]);

  // ── Imperative patcher for non-field side-effects (e.g. avatar upload
  //    already persisted on the server — we just want the form to know). ─
  const patchLocal = useCallback((partial) => {
    setForm((prev) => ({ ...prev, ...partial }));
    serverSnapshot.current = { ...serverSnapshot.current, ...partial };
  }, []);

  const dirty = (() => {
    const snap = serverSnapshot.current || {};
    for (const k of Object.keys(form)) {
      if (form[k] !== snap[k]) return true;
    }
    return false;
  })();

  return {
    form, loading, saving, savedAt, error, fieldErrors, dirty,
    set, flushNow, patchLocal,
  };
}
