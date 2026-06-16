// src/features/chatbots/create/sources/hooks/useChatbotSources.js
//
// Lists, polls, and mutates the knowledge sources attached to a chatbot.
// Polling kicks in whenever a source is in flight (is_processing=true) and
// stops automatically once everything settles, so an idle tab makes zero
// background requests.
//
//   const { sources, loading, error, refresh,
//           addWebsite, addDocument, removeSource,
//           recrawlSource, toggleActive } = useChatbotSources(chatbotId);

import { useCallback, useEffect, useRef, useState } from "react";
import {
  listKnowledgeSources,
  createWebsiteCrawl,
  uploadDocumentSource,
  deleteKnowledgeSource,
  recrawlKnowledgeSource,
  updateKnowledgeSource,
} from "@/services/sourcesService";

const POLL_INTERVAL_MS = 3000;
const POLL_MAX_MS      = 5 * 60 * 1000; // give up tailing a job after 5 minutes

export default function useChatbotSources(chatbotId) {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  // ── Fetch ─────────────────────────────────────────────────────────────
  const fetchSources = useCallback(async () => {
    if (!chatbotId) return [];
    try {
      const data = await listKnowledgeSources({ chatbot: chatbotId });
      const list = Array.isArray(data) ? data : data?.results || [];
      setSources(list);
      setError(null);
      return list;
    } catch (err) {
      setError(err?.response?.data?.detail || "Couldn't load sources.");
      return [];
    }
  }, [chatbotId]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchSources().finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [fetchSources]);

  // ── Polling — only runs while there's at least one in-flight source ──
  const pollStart = useRef(0);
  useEffect(() => {
    const inFlight = sources.some((s) => s.is_processing);
    if (!inFlight) {
      pollStart.current = 0;
      return;
    }
    if (!pollStart.current) pollStart.current = Date.now();
    const id = setInterval(() => {
      if (Date.now() - pollStart.current > POLL_MAX_MS) {
        clearInterval(id);
        return;
      }
      fetchSources();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [sources, fetchSources]);

  // ── Mutations ─────────────────────────────────────────────────────────
  const addWebsite = useCallback(async ({ url, maxPages, title } = {}) => {
    if (!chatbotId) throw new Error("chatbotId required");
    const payload = {
      chatbot:  chatbotId,
      base_url: url,
      ...(maxPages ? { max_pages: maxPages } : {}),
      ...(title ? { title } : {}),
    };
    const created = await createWebsiteCrawl(payload);
    // Refresh from the server so the new row arrives in the same shape as
    // the rest of the list (with website_crawl nested, etc.).
    await fetchSources();
    return created;
  }, [chatbotId, fetchSources]);

  const addDocument = useCallback(async (file, { title, onProgress } = {}) => {
    if (!chatbotId) throw new Error("chatbotId required");
    const res = await uploadDocumentSource(file, {
      chatbot: chatbotId, title,
      onUploadProgress: onProgress,
    });
    await fetchSources();
    return res;
  }, [chatbotId, fetchSources]);

  const removeSource = useCallback(async (sourceId) => {
    // Optimistic — pull it from the list immediately, restore on failure.
    const prev = sources;
    setSources((cur) => cur.filter((s) => s.id !== sourceId));
    try {
      await deleteKnowledgeSource(sourceId);
    } catch (err) {
      setSources(prev);
      throw err;
    }
  }, [sources]);

  const recrawlSource = useCallback(async (sourceId) => {
    try {
      await recrawlKnowledgeSource(sourceId);
      await fetchSources();
    } catch (err) {
      // 409 = already crawling. Treat as a soft success.
      if (err?.response?.status !== 409) throw err;
    }
  }, [fetchSources]);

  const toggleActive = useCallback(async (sourceId, isActive) => {
    const prev = sources;
    setSources((cur) => cur.map((s) =>
      s.id === sourceId ? { ...s, is_active: isActive } : s));
    try {
      await updateKnowledgeSource(sourceId, { is_active: isActive });
    } catch (err) {
      setSources(prev);
      throw err;
    }
  }, [sources]);

  return {
    sources, loading, error,
    refresh: fetchSources,
    addWebsite, addDocument,
    removeSource, recrawlSource, toggleActive,
  };
}
