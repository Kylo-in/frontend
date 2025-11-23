// src/pages/dashboard/create-chatbot/step1/hooks/useWebsiteData.js

import { useState, useEffect } from "react";
import { getChatbotWebsite } from "../../../../../api/chatbotAPI";

/**
 * Responsible for: fetching website meta for chatbotId, exposing websiteData,
 * hasEmbeddings, embeddedPagesCount, crawlStatus and a refresh function.
 * 
 * ✅ NEW: Accepts onCrawlInProgress callback to trigger polling when needed
 */
export default function useWebsiteData(chatbotId, onCrawlInProgress) {
  const [websiteData, setWebsiteData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [crawlStatus, setCrawlStatus] = useState(null);
  const [hasEmbeddings, setHasEmbeddings] = useState(false);
  const [embeddedPagesCount, setEmbeddedPagesCount] = useState(0);

  const fetchWebsiteData = async () => {
    setLoading(true);
    try {
      const data = await getChatbotWebsite(chatbotId);
      if (Array.isArray(data) && data.length > 0) {
        const site = data[0];
        setWebsiteData(site);
        const status = site.crawl_status || null;
        setCrawlStatus(status);
        setHasEmbeddings(Boolean(site.has_embeddings));
        setEmbeddedPagesCount(site.embedded_pages_count || 0);
        
        // ✅ NEW: Notify parent if crawl is in progress
        // This triggers polling and page loading on refresh
        if (["pending", "processing", "in_progress"].includes(status)) {
          console.log("🔄 Crawl in progress detected, notifying parent...");
          if (onCrawlInProgress) {
            onCrawlInProgress();
          }
        }
      } else {
        setWebsiteData(null);
        setCrawlStatus(null);
        setHasEmbeddings(false);
        setEmbeddedPagesCount(0);
      }
    } catch (err) {
      console.error("useWebsiteData: fetch error", err);
      setWebsiteData(null);
      setCrawlStatus(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (chatbotId) fetchWebsiteData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatbotId]);

  return {
    websiteData,
    loading,
    crawlStatus,
    hasEmbeddings,
    embeddedPagesCount,
    fetchWebsiteData,
    setWebsiteData,
    setHasEmbeddings,
    setCrawlStatus,
  };
}