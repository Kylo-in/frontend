// ==========================================================
// File: src/api/chatbotAPI.js (UPDATED WITH TRAINING)
// ==========================================================
import kyloAPI from "./axiosClient";

// ✅ Fetch all chatbots for the authenticated user
export const fetchChatbots = async () => {
  const response = await kyloAPI.get("/chatbots/chatbot/");
  return response.data;
};

// ✅ Create a new chatbot
export const createChatbot = async (payload) => {
  const response = await kyloAPI.post("/chatbots/chatbot/", payload);
  return response.data;
};

// ✅ Fetch chatbot details
export const getChatbotById = async (chatbotId) => {
  const response = await kyloAPI.get(`/chatbots/chatbot/${chatbotId}/`);
  return response.data;
};

// ✅ Delete chatbot
export const deleteChatbot = async (chatbotId) => {
  const response = await kyloAPI.delete(`/chatbots/chatbot/${chatbotId}/`);
  return response.data;
};

// ✅ Add website to chatbot (creates job and starts crawling)
export const addWebsiteToChatbot = async (chatbotId, payload) => {
  const response = await kyloAPI.post(
    `/chatbots/chatbot/${chatbotId}/add-website/`,
    payload
  );
  return response.data;
};

// ✅ Get chatbot website URL and status
export const getChatbotWebsite = async (chatbotId) => {
  const response = await kyloAPI.get(`/chatbots/chatbot/${chatbotId}/website/`);
  return response.data;
};

// ✅ Get crawled pages for a chatbot with real-time status
export const getCrawledPages = async (chatbotId) => {
  const response = await kyloAPI.get(`/chatbots/chatbot/${chatbotId}/crawled-pages/`);
  return response.data;
};

// ✅ Delete a specific crawled page
export const deleteCrawledPage = async (pageId) => {
  const response = await kyloAPI.delete(`/chatbots/crawled-pages/${pageId}/`);
  return response.data;
};

// ✅ Get knowledge source progress
export const getKnowledgeSourceProgress = async (sourceId) => {
  const response = await kyloAPI.get(`/core/knowledge-sources/${sourceId}/progress/`);
  return response.data;
};

// ✅ Get crawled pages for a knowledge source (alternative endpoint)
export const getCrawledPagesBySource = async (sourceId) => {
  const response = await kyloAPI.get(`/knowledgebase/knowledge-sources/${sourceId}/pages/`);
  return response.data;
};

// ✅ Chat (send message)
export const sendChatMessage = async (chatbotId, message, conversationId = null) => {
  const response = await kyloAPI.post(`/chatbots/chatbot/${chatbotId}/chat/`, {
    message,
    conversation_id: conversationId,
  });
  return response.data;
};

// ========================================
// 🆕 NEW: Training & Embedding Functions
// ========================================

/**
 * Train chatbot model (generate embeddings)
 * Creates an embedding job for the chatbot's knowledge source
 * @param {string} chatbotId - The chatbot ID
 * @returns {Promise<Object>} - Job details including job_id and progress_total
 */
export const trainChatbotModel = async (chatbotId) => {
  try {
    const response = await kyloAPI.post(`/chatbots/chatbot/${chatbotId}/train/`);
    return response.data;
  } catch (error) {
    console.error("❌ Train model API error:", error);
    throw error;
  }
};

/**
 * Check training/job status
 * @param {string} jobId - The job ID
 * @returns {Promise<Object>} - Job status details
 */
export const getTrainingStatus = async (jobId) => {
  try {
    const response = await kyloAPI.get(`/core/jobs/${jobId}/status/`);
    return response.data;
  } catch (error) {
    console.error("❌ Get training status error:", error);
    throw error;
  }
};

/**
 * Get all jobs for a specific knowledge source
 * @param {string} knowledgeSourceId - The knowledge source ID
 * @returns {Promise<Array>} - List of jobs
 */
export const getKnowledgeSourceJobs = async (knowledgeSourceId) => {
  try {
    const response = await kyloAPI.get(`/core/knowledge-sources/${knowledgeSourceId}/jobs/`);
    return response.data;
  } catch (error) {
    console.error("❌ Get knowledge source jobs error:", error);
    throw error;
  }
};

/**
 * Cancel a running job
 * @param {string} jobId - The job ID to cancel
 * @returns {Promise<Object>} - Cancellation confirmation
 */
export const cancelJob = async (jobId) => {
  try {
    const response = await kyloAPI.post(`/core/jobs/${jobId}/cancel/`);
    return response.data;
  } catch (error) {
    console.error("❌ Cancel job error:", error);
    throw error;
  }
};

/**
 * Check if chatbot is ready (has embeddings)
 * @param {string} chatbotId - The chatbot ID
 * @returns {Promise<Object>} - Readiness status
 */
export const checkChatbotReadiness = async (chatbotId) => {
  try {
    const response = await kyloAPI.get(`/chatbots/chatbot/${chatbotId}/readiness/`);
    return response.data;
  } catch (error) {
    console.error("❌ Check chatbot readiness error:", error);
    throw error;
  }
};


// ✅ Update chatbot (partial update)
export const updateChatbot = async (chatbotId, payload) => {
  const response = await kyloAPI.patch(`/chatbots/chatbot/${chatbotId}/`, payload);
  return response.data;
};