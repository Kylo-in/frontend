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

export default function useChatbotBuild(chatbotId, onComplete = () => {}) {
  const [state, setState] = useState(STATES.IDLE);
  const [url, setUrl] = useState("");
  const [discovered, setDiscovered] = useState([]);     // [{url,is_junk,reason}]
  const [selected, setSelected] = useState(() => new Set());
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [jobId, setJobId] = useState(null);

  const pollRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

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
      setDiscovered(result.discovered || []);
      // Pre-select non-junk URLs by default
      const initial = new Set(
        (result.discovered || [])
          .filter((d) => !d.is_junk)
          .map((d) => d.url)
      );
      setSelected(initial);
      setState(STATES.SELECTING);
      setMessage(
        `Found ${result.total} pages (${result.junk_count} likely junk, pre-deselected).`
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
          setError(status.error_message || `Build ${status.status}.`);
          setState(STATES.FAILED);
          sessionStorage.removeItem(STORAGE_KEY(chatbotId));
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
    setError("");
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
  }, [chatbotId, selected, startPolling]);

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

        const list = Array.isArray(remote.discovered) ? remote.discovered : [];
        setDiscovered(list);

        // Pre-select non-junk URLs only if we don't already have a selection.
        setSelected((prev) => {
          if (prev.size > 0) return prev;
          return new Set(list.filter((d) => !d.is_junk).map((d) => d.url));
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
  }, [chatbotId, stopPolling]);

  return {
    // state
    state, STATES,
    url, setUrl,
    discovered, selected,
    progress, message, error, jobId,

    // actions
    discover, build, reset,
    toggleUrl, selectAll, selectNone, selectNonJunk,
  };
}
