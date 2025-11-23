// src/pages/dashboard/create-chatbot/step1/hooks/useCrawlPolling.js

import { useCallback, useEffect, useRef, useState } from "react";
import { getCrawledPages } from "../../../../../api/chatbotAPI";

/**
 * Polls getCrawledPages when isPolling true. Exposes:
 * - crawledPages, categorizedPages, pageStats, crawlStatus
 * - startPolling(), stopPolling()
 * 
 * ✅ UPDATED: Better state management, prevents duplicate polling,
 * loads pages immediately when needed
 */
export default function useCrawlPolling(chatbotId, initialPolling = false) {
  const [crawledPages, setCrawledPages] = useState([]);
  const [categorizedPages, setCategorizedPages] = useState({});
  const [pageStats, setPageStats] = useState({ found: 0, crawled: 0, failed: 0 });
  const [crawlStatus, setCrawlStatus] = useState(null);
  const [loadingPages, setLoadingPages] = useState(false);
  const [isPollingActive, setIsPollingActive] = useState(false);

  const intervalRef = useRef(null);

  const categorizePages = useCallback((pages) => {
    const categories = {};
    pages.forEach((page) => {
      try {
        const urlObj = new URL(page.url);
        const pathParts = urlObj.pathname.split("/").filter(Boolean);
        const category = pathParts.length > 0 
          ? pathParts[0].charAt(0).toUpperCase() + pathParts[0].slice(1) 
          : "General";
        if (!categories[category]) categories[category] = [];
        categories[category].push(page);
      } catch {
        if (!categories.General) categories.General = [];
        categories.General.push(page);
      }
    });
    return categories;
  }, []);

  const pollOnce = async () => {
    try {
      const data = await getCrawledPages(chatbotId);
      const pages = data.pages || [];
      setCrawledPages(pages);
      setCategorizedPages(categorizePages(pages));
      setPageStats({
        found: data.pages_found || 0,
        crawled: data.pages_crawled || 0,
        failed: data.pages_failed || 0,
      });
      setCrawlStatus(data.crawl_status || null);
      return data;
    } catch (err) {
      console.error("useCrawlPolling pollOnce error", err);
      throw err;
    }
  };

  const startPolling = useCallback((interval = 8000) => {
    // ✅ Prevent duplicate polling
    if (intervalRef.current) {
      console.log("⚠️ Polling already active, skipping...");
      return;
    }
    
    console.log("🚀 Starting crawl polling...");
    setLoadingPages(true);
    setIsPollingActive(true);
    
    // ✅ Do immediate poll first to load pages instantly
    pollOnce()
      .then((data) => {
        setLoadingPages(false);
        
        // ✅ Check if already completed - don't start interval
        if (["completed", "failed"].includes(data.crawl_status)) {
          console.log("✅ Crawl already completed, no polling needed");
          setIsPollingActive(false);
          return;
        }
        
        // ✅ Start interval polling for active crawls
        console.log("⏱️ Starting interval polling every", interval, "ms");
        intervalRef.current = setInterval(async () => {
          try {
            const pollData = await pollOnce();
            if (["completed", "failed"].includes(pollData.crawl_status)) {
              stopPolling();
              setLoadingPages(false);
              console.log("✅ Crawl completed! Status:", pollData.crawl_status);
            }
          } catch (err) {
            console.error("❌ Polling error:", err);
          }
        }, interval);
      })
      .catch((err) => {
        console.error("❌ Initial poll failed:", err);
        setLoadingPages(false);
        setIsPollingActive(false);
      });
  }, [chatbotId]); // eslint-disable-line react-hooks/exhaustive-deps

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      console.log("🛑 Stopping crawl polling");
      clearInterval(intervalRef.current);
      intervalRef.current = null;
      setIsPollingActive(false);
    }
  }, []);

  // ✅ UPDATED: Load pages on mount if chatbot has a website
  // This handles: fresh load, refresh during crawl, refresh after crawl completes
  useEffect(() => {
    if (chatbotId) {
      console.log("📥 Loading crawled pages on mount...");
      pollOnce()
        .then((data) => {
          console.log(`✅ Loaded ${data.pages?.length || 0} pages, status: ${data.crawl_status}`);
        })
        .catch((err) => {
          // 404 is expected if no website/crawl exists yet
          if (err.response?.status !== 404) {
            console.error("Failed to load initial pages:", err);
          }
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatbotId]);

  // ✅ Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        console.log("🧹 Cleaning up polling on unmount");
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return {
    crawledPages,
    categorizedPages,
    pageStats,
    crawlStatus,
    loadingPages,
    isPollingActive,
    pollOnce,
    startPolling,
    stopPolling,
    setCrawledPages,
    setCategorizedPages,
    setCrawlStatus,
  };
}