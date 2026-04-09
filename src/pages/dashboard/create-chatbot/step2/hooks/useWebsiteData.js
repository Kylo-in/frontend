// src/pages/dashboard/create-chatbot/step1/hooks/useWebsiteData.js

import { useState, useEffect, useCallback, useRef } from "react";
import { getChatbotWebsite } from "../../../../../api/chatbotAPI";

/**
 * Custom hook to fetch and manage website data for a chatbot
 * 
 * @param {string} chatbotId - The chatbot ID
 * @param {Function} onCrawlInProgress - Callback when crawl is detected as in-progress
 * @param {Function} handleError - Error handler function (optional)
 * @returns {Object} Website data and related states
 */
export default function useWebsiteData(chatbotId, onCrawlInProgress, handleError = null) {
  const [websiteData, setWebsiteData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [crawlStatus, setCrawlStatus] = useState(null);
  const [hasEmbeddings, setHasEmbeddings] = useState(false);
  const [embeddedPagesCount, setEmbeddedPagesCount] = useState(0);
  const [activeJobId, setActiveJobId] = useState(null); // ✅ Store active job ID

  // ✅ Use refs to store callbacks to prevent dependency issues
  const onCrawlInProgressRef = useRef(onCrawlInProgress);
  const handleErrorRef = useRef(handleError);

  // ✅ Keep refs updated
  useEffect(() => {
    onCrawlInProgressRef.current = onCrawlInProgress;
    handleErrorRef.current = handleError;
  }, [onCrawlInProgress, handleError]);

  // ✅ Track if we're currently fetching to prevent duplicate calls
  const isFetchingRef = useRef(false);

  const fetchWebsiteData = useCallback(async () => {
    if (!chatbotId) {
      setLoading(false);
      return;
    }

    // ✅ Prevent duplicate concurrent requests
    if (isFetchingRef.current) {
      console.log("⚠️ Fetch already in progress, skipping...");
      return;
    }

    isFetchingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      console.log("📡 Fetching website data for chatbot:", chatbotId);
      const response = await getChatbotWebsite(chatbotId);

      if (Array.isArray(response) && response.length > 0) {
        const website = response[0];
        setWebsiteData(website);
        setCrawlStatus(website.crawl_status || null);
        setHasEmbeddings(website.has_embeddings || false);
        setEmbeddedPagesCount(website.embedded_pages_count || 0);
        setActiveJobId(website.active_job_id || null); // ✅ Store job ID if exists

        // Trigger callback if crawl is in progress
        const inProgressStatuses = ["pending", "processing", "in_progress"];
        if (inProgressStatuses.includes(website.crawl_status)) {
          if (onCrawlInProgressRef.current) {
            onCrawlInProgressRef.current();
          }
        }
      } else {
        setWebsiteData(null);
        setCrawlStatus(null);
        setHasEmbeddings(false);
        setEmbeddedPagesCount(0);
        setActiveJobId(null);
      }
    } catch (err) {
      console.error("❌ Error fetching website data:", err);
      
      // Use error handler if provided
      if (handleErrorRef.current) {
        const wasHandled = handleErrorRef.current(err);
        if (!wasHandled) {
          setError("Failed to load website data");
        }
      } else {
        setError("Failed to load website data");
      }
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [chatbotId]); // ✅ Only chatbotId as dependency

  // ✅ Only fetch once on mount or when chatbotId changes
  useEffect(() => {
    fetchWebsiteData();
  }, [chatbotId]); // ✅ Removed fetchWebsiteData from dependencies

  return {
    websiteData,
    loading,
    error,
    crawlStatus,
    hasEmbeddings,
    embeddedPagesCount,
    activeJobId, // ✅ Export job ID
    fetchWebsiteData,
    setWebsiteData,
    setHasEmbeddings,
    setCrawlStatus,
  };
}