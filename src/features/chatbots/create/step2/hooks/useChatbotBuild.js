// src/features/chatbots/create/step2/hooks/useChatbotBuild.js
// ==========================================================
// useChatbotBuild — unified state for the new chatbot creation flow.
//
//   IDLE → DISCOVERING → SELECTING → BUILDING → DONE
//                                ↘ FAILED
//
// One hook owns: input URL, discovery, page selection, build kickoff,
// and progress polling. Replaces the trio of useWebsiteForm +
// useCrawlPolling + useTrainingJob.
// ==========================================================

import { useCallback, useEffect, useRef, useState } from "react";
import {
  discoverWebsite,
  buildChatbot,
  getTrainingStatus,
  getDiscoveryState,
} from "@/services/chatbotService";

const STATES = Object.freeze({
  IDLE: "idle",
  DISCOVERING: "discovering",
  SELECTING: "selecting",
  BUILDING: "building",
  DONE: "done",
  FAILED: "failed",
});

const POLL_MS = 2500;
const STORAGE_KEY = (chatbotId) => `build_job_${chatbotId}`;

// Pull the real numbers out of an over-the-character-limit stop message
// (format owned by pipeline_service.kb_limit_stop_message). Returns the
// measured cost so the UI can say exactly how many pages fit — no estimate.
export function parseLimitInfo(msg) {
  if (!msg) return null;
  const m = msg.match(
    /These\s+([\d,]+)\s+page\(s\)\s+need\s+~([\d,]+)\s+characters,\s*but only\s+~([\d,]+)\s+characters.*?about\s+([\d,]+)\s+over/i
  );
  if (!m) return null;
  const n = (s) => parseInt(s.replace(/,/g, ""), 10);
  const pages = n(m[1]), needed = n(m[2]), free = n(m[3]), over = n(m[4]);
  const perPage = pages > 0 ? needed / pages : 0;
  const fits = perPage > 0 ? Math.max(0, Math.floor(free / perPage)) : 0;
  return { pages, needed, free, over, perPage: Math.round(perPage), fits };
}

export default function useChatbotBuild(chatbotId, onComplete = () => {}) {
  const [state, setState] = useState(STATES.IDLE);
  const [url, setUrl] = useState("");
  const [discovered, setDiscovered] = useState([]);     // [{url,is_junk,reason}]
  const [selected, setSelected] = useState(() => new Set());
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [jobId, setJobId] = useState(null);
  // Server-side KnowledgeSource id (returned by discover/hydrate) so callers
  // can clean up an abandoned empty source.
  const [knowledgeSourceId, setKnowledgeSourceId] = useState(null);
  // Structured info from an over-the-character-limit stop (or null).
  const [limitInfo, setLimitInfo] = useState(null);
  // Plan page-quota snapshot from the discover endpoint:
  // {cap, used, remaining, unlimited}. Drives the "found N, plan allows M" UI.
  const [pageLimit, setPageLimit] = useState(null);

  const pollRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  // Mirror `discovered` into a ref so the polling closure (created once per
  // build) can read the current list without being re-created on every change.
  const discoveredRef = useRef(discovered);
  useEffect(() => { discoveredRef.current = discovered; }, [discovered]);

  // ----------------------------------------------------------------
  // DISCOVER
  // ----------------------------------------------------------------
  const discover = useCallback(async () => {
    setError("");
    if (!url.trim()) {
      setError("Enter a URL first.");
      return;
    }
    setState(STATES.DISCOVERING);
    setMessage("Looking for sitemap...");
    try {
      const result = await discoverWebsite(chatbotId, url.trim());
      if (result.knowledge_source_id) setKnowledgeSourceId(result.knowledge_source_id);
      setDiscovered(result.discovered || []);
      const pl = result.page_limit || null;
      setPageLimit(pl);
      // Pre-select non-junk URLs, but never more than the plan allows to be
      // added — the user can then deselect/swap within that budget.
      const nonJunk = (result.discovered || [])
        .filter((d) => !d.is_junk)
        .map((d) => d.url);
      const cap = pl && !pl.unlimited && typeof pl.remaining === "number" ? pl.remaining : null;
      const initial = new Set(cap != null ? nonJunk.slice(0, Math.max(0, cap)) : nonJunk);
      setSelected(initial);
      setState(STATES.SELECTING);
      const approx = pl && pl.approx ? "~" : "";
      setMessage(
        cap != null
          ? `Found ${result.total} pages. Your plan allows ${approx}${cap} more (shared across all agents) — selected ${initial.size}. Deselect any you don't need.`
          : `Found ${result.total} pages (${result.junk_count} likely junk, pre-deselected).`
      );
    } catch (err) {
      console.error("Discovery failed:", err);
      const detail = err?.response?.data?.detail || err.message || "Discovery failed.";
      setError(detail);
      setState(STATES.FAILED);
    }
  }, [chatbotId, url]);

  // ----------------------------------------------------------------
  // SELECTION HELPERS
  // ----------------------------------------------------------------
  const toggleUrl = useCallback((u) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(u)) next.delete(u);
      else next.add(u);
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    setSelected(new Set(discovered.map((d) => d.url)));
  }, [discovered]);

  const selectNone = useCallback(() => {
    setSelected(new Set());
  }, []);

  const selectNonJunk = useCallback(() => {
    setSelected(
      new Set(discovered.filter((d) => !d.is_junk).map((d) => d.url))
    );
  }, [discovered]);

  // ----------------------------------------------------------------
  // POLL JOB STATUS
  // ----------------------------------------------------------------
  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const startPolling = useCallback((id) => {
    if (pollRef.current) return;
    pollRef.current = setInterval(async () => {
      try {
        const status = await getTrainingStatus(id);

        // Backend returns 503 + {transient:true} when Postgres is briefly
        // unavailable. The interceptor turns that into a thrown error, so
        // the catch below handles it. This success branch only runs for 2xx.
        const p = Math.min(status.progress_percentage ?? 0, 100);
        setProgress(p);
        if (status.progress_message) setMessage(status.progress_message);

        if (status.status === "completed") {
          stopPolling();
          setProgress(100);
          setMessage("Done.");
          setState(STATES.DONE);
          sessionStorage.removeItem(STORAGE_KEY(chatbotId));
          onCompleteRef.current(status);
        } else if (["failed", "cancelled"].includes(status.status)) {
          stopPolling();
          sessionStorage.removeItem(STORAGE_KEY(chatbotId));
          setError(status.error_message || `Build ${status.status}.`);
          // Over the KB character limit isn't a dead end — the user just
          // picked too many pages. Drop back to SELECTING (the discovered
          // list + current selection are preserved) so they can deselect and
          // rebuild WITHOUT re-scanning the site. Any other failure is
          // terminal → FAILED.
          if (status.error_code === "kb_character_limit" && discoveredRef.current.length > 0) {
            setProgress(0);
            setMessage("");
            setLimitInfo(parseLimitInfo(status.error_message));
            setState(STATES.SELECTING);
          } else {
            setState(STATES.FAILED);
          }
        }
      } catch (err) {
        const code = err?.response?.status;
        const data = err?.response?.data;

        // 503 with transient flag = DB blip. Just keep polling.
        if (code === 503 || data?.transient) {
          setMessage("Database is recovering — still building...");
          return;
        }
        // Network blip / no response — silently retry next tick.
        if (!code) {
          return;
        }
        // 404 = job really gone. Real failure.
        if (code === 404) {
          stopPolling();
          setError("Build job not found.");
          setState(STATES.FAILED);
          sessionStorage.removeItem(STORAGE_KEY(chatbotId));
        }
        // Other 5xx — log but don't flip the UI; next tick will retry.
        if (code >= 500) {
          console.warn("Poll got", code, "— retrying");
        }
      }
    }, POLL_MS);
  }, [chatbotId, stopPolling]);

  // ----------------------------------------------------------------
  // BUILD
  // ----------------------------------------------------------------
  const build = useCallback(async () => {
    if (selected.size === 0) {
      setError("Select at least one page.");
      return;
    }
    // Block client-side when the selection exceeds the plan's page budget so
    // the user gets an instant, specific message instead of a 402 from /build.
    if (
      pageLimit && !pageLimit.unlimited &&
      typeof pageLimit.remaining === "number" &&
      selected.size > pageLimit.remaining
    ) {
      setError(
        `You've selected ${selected.size} pages but your plan allows ${pageLimit.remaining} more. ` +
        `Deselect ${selected.size - pageLimit.remaining}, or upgrade for a higher limit.`
      );
      return;
    }
    setError("");
    setLimitInfo(null);
    setState(STATES.BUILDING);
    setProgress(0);
    setMessage("Queuing build...");

    try {
      const urls = Array.from(selected);
      const result = await buildChatbot(chatbotId, urls);
      setJobId(result.job_id);
      sessionStorage.setItem(STORAGE_KEY(chatbotId), result.job_id);
      startPolling(result.job_id);
    } catch (err) {
      console.error("Build kickoff failed:", err);
      // A 409 means a job is already running — just resume polling it.
      const data = err?.response?.data;
      if (err?.response?.status === 409 && data?.job_id) {
        setJobId(data.job_id);
        sessionStorage.setItem(STORAGE_KEY(chatbotId), data.job_id);
        startPolling(data.job_id);
        setMessage("Resuming existing build...");
        return;
      }
      setError(data?.detail || err.message || "Failed to start build.");
      setState(STATES.FAILED);
    }
  }, [chatbotId, selected, startPolling, pageLimit]);

  // ----------------------------------------------------------------
  // HYDRATE on mount from the server. Restores:
  //   • the discovered URL list (so SELECTING state survives navigation)
  //   • an in-flight build job (so the progress bar resumes)
  //   • the DONE state if the KS is already indexed
  // ----------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;

    (async () => {
      // Server-side state first — that's the source of truth.
      try {
        const remote = await getDiscoveryState(chatbotId);
        if (cancelled) return;

        if (remote.base_url) setUrl(remote.base_url);
        if (remote.knowledge_source_id) setKnowledgeSourceId(remote.knowledge_source_id);

        const list = Array.isArray(remote.discovered) ? remote.discovered : [];
        setDiscovered(list);
        const pl = remote.page_limit || null;
        setPageLimit(pl);

        // Pre-select non-junk URLs only if we don't already have a selection,
        // capped to the plan's remaining page budget.
        setSelected((prev) => {
          if (prev.size > 0) return prev;
          const nonJunk = list.filter((d) => !d.is_junk).map((d) => d.url);
          const cap = pl && !pl.unlimited && typeof pl.remaining === "number" ? pl.remaining : null;
          return new Set(cap != null ? nonJunk.slice(0, Math.max(0, cap)) : nonJunk);
        });

        // Decide which state to land in.
        if (remote.active_job_id) {
          setJobId(remote.active_job_id);
          setState(STATES.BUILDING);
          setProgress(Math.min(remote.active_job_progress ?? 0, 100));
          setMessage("Resuming build...");
          sessionStorage.setItem(STORAGE_KEY(chatbotId), remote.active_job_id);
          startPolling(remote.active_job_id);
          return;
        }
        if (remote.is_indexed && list.length > 0) {
          setState(STATES.DONE);
          setProgress(100);
          setMessage("Already built.");
          return;
        }
        if (list.length > 0) {
          setState(STATES.SELECTING);
          setMessage(
            `Restored ${list.length} discovered pages — pick the ones to build.`
          );
        }
      } catch (_err) {
        // No server state — fall back to sessionStorage for an in-flight job.
        const persisted = sessionStorage.getItem(STORAGE_KEY(chatbotId));
        if (!persisted) return;
        try {
          const status = await getTrainingStatus(persisted);
          if (cancelled) return;
          if (["queued", "processing"].includes(status.status)) {
            setJobId(persisted);
            setState(STATES.BUILDING);
            setProgress(Math.min(status.progress_percentage ?? 0, 100));
            setMessage(status.progress_message || "Resuming...");
            startPolling(persisted);
          } else {
            sessionStorage.removeItem(STORAGE_KEY(chatbotId));
          }
        } catch {
          sessionStorage.removeItem(STORAGE_KEY(chatbotId));
        }
      }
    })();

    return () => {
      cancelled = true;
      stopPolling();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatbotId]);

  // ----------------------------------------------------------------
  // RESET
  // ----------------------------------------------------------------
  const reset = useCallback(() => {
    stopPolling();
    sessionStorage.removeItem(STORAGE_KEY(chatbotId));
    setState(STATES.IDLE);
    setDiscovered([]);
    setSelected(new Set());
    setProgress(0);
    setMessage("");
    setError("");
    setJobId(null);
    setLimitInfo(null);
    setPageLimit(null);
  }, [chatbotId, stopPolling]);

  // Derived plan-cap helpers for the selection UI.
  const remaining =
    pageLimit && !pageLimit.unlimited && typeof pageLimit.remaining === "number"
      ? pageLimit.remaining
      : null;
  const overCap = remaining != null && selected.size > remaining;

  return {
    // state
    state, STATES,
    url, setUrl,
    discovered, selected,
    progress, message, error, jobId,
    knowledgeSourceId, limitInfo,
    pageLimit, remaining, overCap,

    // actions
    discover, build, reset,
    toggleUrl, selectAll, selectNone, selectNonJunk,
  };
}
