// ==========================================================
// File: src/api/chatbotAPI.js (AVATAR FUNCTIONS ADDED)
// ==========================================================
import kyloAPI from "./axiosClient";

// ========================================
// 🆕 AVATAR MANAGEMENT
// ========================================

/**
 * Fetch all available avatars (global + user's custom)
 * GET /api/v1/chatbots/avatars/
 */
export const fetchAvailableAvatars = async () => {
  const response = await kyloAPI.get("/chatbots/avatars/");
  return response.data;
};

/**
 * Fetch only global/system avatars
 * GET /api/v1/chatbots/avatars/global/
 */
export const fetchGlobalAvatars = async () => {
  const response = await kyloAPI.get("/chatbots/avatars/global/");
  return response.data;
};

/**
 * Assign avatar to chatbot
 * POST /api/v1/chatbots/chatbots/{chatbotId}/assign-avatar/
 * 
 * @param {string} chatbotId - Chatbot UUID
 * @param {string|null} avatarId - Avatar UUID or null to remove
 */
export const assignAvatarToChatbot = async (chatbotId, avatarId) => {
  const response = await kyloAPI.post(
    `/chatbots/chatbots/${chatbotId}/assign-avatar/`,
    { avatar_id: avatarId }
  );
  return response.data;
};

// ========================================
// EXISTING FUNCTIONS (keeping for reference)
// ========================================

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
  const response = await kyloAPI.get(
    `/chatbots/chatbot/${chatbotId}/crawled-pages/`
  );
  return response.data;
};

// ✅ Delete a specific crawled page
export const deleteCrawledPage = async (pageId) => {
  const response = await kyloAPI.delete(`/chatbots/crawled-pages/${pageId}/`);
  return response.data;
};

// ✅ Get knowledge source progress
export const getKnowledgeSourceProgress = async (sourceId) => {
  const response = await kyloAPI.get(
    `/core/knowledge-sources/${sourceId}/progress/`
  );
  return response.data;
};

// ✅ Get crawled pages for a knowledge source (alternative endpoint)
export const getCrawledPagesBySource = async (sourceId) => {
  const response = await kyloAPI.get(
    `/knowledgebase/knowledge-sources/${sourceId}/pages/`
  );
  return response.data;
};

// ✅ Chat (send message)
export const sendChatMessage = async (
  chatbotId,
  message,
  conversationId = null
) => {
  const response = await kyloAPI.post(`/chatbots/chatbot/${chatbotId}/chat/`, {
    message,
    conversation_id: conversationId,
  });
  return response.data;
};

// ========================================
// 🆕 Training & Embedding Functions
// ========================================

/**
 * Train chatbot model (generate embeddings)
 */
export const trainChatbotModel = async (chatbotId) => {
  try {
    const response = await kyloAPI.post(
      `/chatbots/chatbot/${chatbotId}/train/`
    );
    return response.data;
  } catch (error) {
    console.error("❌ Train model API error:", error);
    throw error;
  }
};

/**
 * Check training/job status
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
 */
export const getKnowledgeSourceJobs = async (knowledgeSourceId) => {
  try {
    const response = await kyloAPI.get(
      `/core/knowledge-sources/${knowledgeSourceId}/jobs/`
    );
    return response.data;
  } catch (error) {
    console.error("❌ Get knowledge source jobs error:", error);
    throw error;
  }
};

/**
 * Cancel a running job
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
 * ⚠️ Requires a backend `/chatbot/<id>/readiness/` view.
 */
export const checkChatbotReadiness = async (chatbotId) => {
  try {
    const response = await kyloAPI.get(
      `/chatbots/chatbot/${chatbotId}/readiness/`
    );
    return response.data;
  } catch (error) {
    console.error("❌ Check chatbot readiness error:", error);
    throw error;
  }
};

// ✅ Update chatbot (partial update)
export const updateChatbot = async (chatbotId, payload) => {
  const response = await kyloAPI.patch(
    `/chatbots/chatbot/${chatbotId}/`,
    payload
  );
  return response.data;
};

// ========================================
// 🆕 EMBED / WIDGET CONFIG ENDPOINTS
// ========================================

/**
 * Get embed code + current widget configuration
 * Backend: path("chatbots/<uuid:chatbot_id>/embed-code/", ...)
 * Full URL: /api/v1/chatbots/chatbots/<id>/embed-code/
 */
export const getEmbedConfig = async (chatbotId) => {
  const response = await kyloAPI.get(
    `/chatbots/chatbots/${chatbotId}/embed-code/`
  );
  // { embed_code, react_example, preview_url, configuration, chatbot }
  return response.data;
};

/**
 * Update widget configuration (colors, texts, position, etc.)
 * Backend: path("chatbots/<uuid:chatbot_id>/widget-config/", ...)
 */
export const updateWidgetConfig = async (chatbotId, config) => {
  const response = await kyloAPI.post(
    `/chatbots/chatbots/${chatbotId}/widget-config/`,
    config
  );
  // { message, configuration }
  return response.data;
};

/**
 * Regenerate embed token (security reset)
 * Backend: path("chatbots/<uuid:chatbot_id>/regenerate-token/", ...)
 */
export const regenerateEmbedToken = async (chatbotId) => {
  const response = await kyloAPI.post(
    `/chatbots/chatbots/${chatbotId}/regenerate-token/`
  );
  // { message, old_token, new_token, warning }
  return response.data;
};

/**
 * Enable / disable embedding
 * Backend: path("chatbots/<uuid:chatbot_id>/toggle-embed/", ...)
 */
export const toggleEmbed = async (chatbotId, enabled) => {
  const payload =
    typeof enabled === "boolean" ? { enabled } : {}; // toggle if undefined
  const response = await kyloAPI.post(
    `/chatbots/chatbots/${chatbotId}/toggle-embed/`,
    payload
  );
  // { message, is_embed_enabled }
  return response.data;
};


/**
 * GET identity data + available avatars for step 1
 * GET /api/v1/chatbots/chatbot/{chatbotId}/identity/
 */
export const getChatbotIdentity = async (chatbotId) => {
  const response = await kyloAPI.get(`/chatbots/chatbot/${chatbotId}/identity/`);
  return response.data;
};

/**
 * Save identity step (display_name, greeting, personality, instructions, avatar)
 * POST /api/v1/chatbots/chatbot/{chatbotId}/identity/
 */
export const saveChatbotIdentity = async (chatbotId, payload) => {
  const response = await kyloAPI.post(`/chatbots/chatbot/${chatbotId}/identity/`, payload);
  return response.data;
};