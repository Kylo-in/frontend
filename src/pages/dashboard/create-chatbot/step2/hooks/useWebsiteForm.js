// src/pages/dashboard/create-chatbot/step1/hooks/useWebsiteForm.js

import { useState, useEffect } from "react";
import { validateUrl } from "../utils/validateUrl";
import { addWebsiteToChatbot } from "../../../../../api/chatbotAPI";

/**
 * Manages form state and submission for website URL input.
 * Returns: url, setUrl, error, setError, isValidUrl, isSubmitting, handleChange, handleSubmit
 */
export default function useWebsiteForm(chatbotId, websiteData, onSuccess) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [isValidUrl, setIsValidUrl] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync URL with websiteData when it loads
  useEffect(() => {
    if (websiteData?.base_url) {
      setUrl(websiteData.base_url);
      setIsValidUrl(true);
    }
  }, [websiteData]);

  const handleChange = (e) => {
    const value = e.target.value;
    setUrl(value);
    setError("");

    if (value.trim()) {
      const valid = validateUrl(value);
      setIsValidUrl(valid);
      if (!valid) setError("Please enter a valid URL");
    } else {
      setIsValidUrl(false);
    }
  };

  const handleSubmit = async () => {
    if (!isValidUrl) {
      setError("Please enter a valid URL before continuing");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      let formattedUrl = url.trim();
      if (!formattedUrl.startsWith("http")) {
        formattedUrl = `https://${formattedUrl}`;
      }

      console.log("🚀 Starting crawl for:", formattedUrl);

      await addWebsiteToChatbot(chatbotId, {
        base_url: formattedUrl,
        max_depth: 3,
      });

      if (onSuccess) await onSuccess();
    } catch (err) {
      console.error("❌ Failed to add website:", err);
      setError(
        err.response?.data?.detail || "Failed to add website. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    url,
    setUrl,
    error,
    setError,
    isValidUrl,
    isSubmitting,
    handleChange,
    handleSubmit,
  };
}