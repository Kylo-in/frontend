// src/services/chatbotService.js
// All chatbot endpoints (CRUD, identity, avatars, training, embed config).
// Per style guide §8: one service file per backend app, verb + resource names.

import kyloAPI from "./apiClient";

// ── Avatars ──────────────────────────────────────────────────
export const fetchAvailableAvatars = async () => {
  const response = await kyloAPI.get("/chatbots/avatars/");
  return response.data;
};

export const fetchGlobalAvatars = async () => {
  const response = await kyloAPI.get("/chatbots/avatars/global/");
  return response.data;
};

// Create a custom avatar — accepts either an existing image_url or a base64
// data URL produced by FileReader. Returns the persisted Avatar row.
export const createAvatar = async ({ image_url, description = "" } = {}) => {
  const response = await kyloAPI.post("/chatbots/avatars/create/", {
    image_url,
    description,
    is_custom_upload: true,
  });
  return response.data;
};

export const assignAvatarToChatbot = async (chatbotId, avatarId) => {
  const response = await kyloAPI.post(
    `/chatbots/chatbots/${chatbotId}/assign-avatar/`,
    { avatar_id: avatarId }
  );
  return response.data;
};

// ── Tools / Skills ───────────────────────────────────────────
// Catalog of every available capability (drives the Skills toggle grid).
export const fetchToolCatalog = async () => {
  const response = await kyloAPI.get("/chatbots/chatbot/tools/catalog/");
  return response.data; // { tools: [{ key, name, description, requires_config }] }
};

// ── Models ───────────────────────────────────────────────────
// Catalog of selectable AI models (drives the Behaviour-tab model picker).
export const fetchModelCatalog = async () => {
  const response = await kyloAPI.get("/chatbots/chatbot/models/catalog/");
  return response.data; // { models: [{ value, label, sub, badge, min_tier, is_reasoning }] }
};

// Persist a bot's enabled tools + per-tool config. Reuses the chatbot PATCH.
export const updateChatbotTools = async (chatbotId, { enabled_tools, tool_config }) => {
  const payload = {};
  if (enabled_tools !== undefined) payload.enabled_tools = enabled_tools;
  if (tool_config !== undefined) payload.tool_config = tool_config;
  const response = await kyloAPI.patch(`/chatbots/chatbot/${chatbotId}/`, payload);
  return response.data;
};

// ── Chatbot CRUD ─────────────────────────────────────────────
export const fetchChatbots = async () => {
  const response = await kyloAPI.get("/chatbots/chatbot/");
  return response.data;
};

export const createChatbot = async (payload) => {
  const response = await kyloAPI.post("/chatbots/chatbot/", payload);
  return response.data;
};

export const getChatbotById = async (chatbotId) => {
  const response = await kyloAPI.get(`/chatbots/chatbot/${chatbotId}/`);
  return response.data;
};

// Mint a short-lived signed token that authorises an EPHEMERAL preview/test
// chat. The dashboard passes it to the preview widget so test messages run the
// AI but are never stored or metered. Returns { preview_token, expires_in }.
export const fetchPreviewToken = async (chatbotId) => {
  const response = await kyloAPI.get(`/chatbots/chatbot/${chatbotId}/preview-token/`);
  return response.data;
};

export const updateChatbot = async (chatbotId, payload) => {
  const response = await kyloAPI.patch(`/chatbots/chatbot/${chatbotId}/`, payload);
  return response.data;
};

export const deleteChatbot = async (chatbotId) => {
  const response = await kyloAPI.delete(`/chatbots/chatbot/${chatbotId}/`);
  return response.data;
};

// ── Website / discovery / build ──────────────────────────────
export const addWebsiteToChatbot = async (chatbotId, payload) => {
  const response = await kyloAPI.post(
    `/chatbots/chatbot/${chatbotId}/add-website/`,
    payload
  );
  return response.data;
};

export const discoverWebsite = async (chatbotId, url, maxUrls = 10000) => {
  const response = await kyloAPI.post(
    `/chatbots/chatbot/${chatbotId}/discover/`,
    { url, max_urls: maxUrls }
  );
  return response.data;
};

export const getDiscoveryState = async (chatbotId) => {
  const response = await kyloAPI.get(`/chatbots/chatbot/${chatbotId}/discover/`);
  return response.data;
};

export const buildChatbot = async (chatbotId, urls) => {
  const response = await kyloAPI.post(
    `/chatbots/chatbot/${chatbotId}/build/`,
    { urls }
  );
  return response.data;
};

export const getChatbotWebsite = async (chatbotId) => {
  const response = await kyloAPI.get(`/chatbots/chatbot/${chatbotId}/website/`);
  return response.data;
};

export const getCrawledPages = async (chatbotId) => {
  const response = await kyloAPI.get(
    `/chatbots/chatbot/${chatbotId}/crawled-pages/`
  );
  return response.data;
};

export const deleteCrawledPage = async (pageId) => {
  const response = await kyloAPI.delete(`/chatbots/crawled-pages/${pageId}/`);
  return response.data;
};

export const getKnowledgeSourceProgress = async (sourceId) => {
  const response = await kyloAPI.get(
    `/core/knowledge-sources/${sourceId}/progress/`
  );
  return response.data;
};

export const getCrawledPagesBySource = async (sourceId) => {
  const response = await kyloAPI.get(
    `/knowledgebase/knowledge-sources/${sourceId}/pages/`
  );
  return response.data;
};

// ── Chat ─────────────────────────────────────────────────────
export const sendChatMessage = async (chatbotId, message, conversationId = null) => {
  const response = await kyloAPI.post(`/chatbots/chatbot/${chatbotId}/chat/`, {
    message,
    conversation_id: conversationId,
  });
  return response.data;
};

// ── Training / jobs ──────────────────────────────────────────
export const trainChatbotModel = async (chatbotId) => {
  const response = await kyloAPI.post(`/chatbots/chatbot/${chatbotId}/train/`);
  return response.data;
};

export const getTrainingStatus = async (jobId) => {
  const response = await kyloAPI.get(`/core/jobs/${jobId}/status/`);
  return response.data;
};

export const getKnowledgeSourceJobs = async (knowledgeSourceId) => {
  const response = await kyloAPI.get(
    `/core/knowledge-sources/${knowledgeSourceId}/jobs/`
  );
  return response.data;
};

export const cancelJob = async (jobId) => {
  const response = await kyloAPI.post(`/core/jobs/${jobId}/cancel/`);
  return response.data;
};

// "Improve with AI" — one-shot LLM rewrite of a bot's system instructions.
// Pass the current (possibly unsaved) draft; returns the improved text.
export const improveInstructions = async (chatbotId, instructions = "") => {
  const response = await kyloAPI.post(
    `/chatbots/chatbot/${chatbotId}/improve-instructions/`,
    { instructions }
  );
  return response.data?.improved ?? "";
};

export const checkChatbotReadiness = async (chatbotId) => {
  const response = await kyloAPI.get(
    `/chatbots/chatbot/${chatbotId}/readiness/`
  );
  return response.data;
};

export const retrainChatbot = async (chatbotId) => {
  const response = await kyloAPI.post(`/chatbots/chatbot/${chatbotId}/retrain/`);
  return response.data;
};

// ── Identity (step 1) ────────────────────────────────────────
export const getChatbotIdentity = async (chatbotId) => {
  const response = await kyloAPI.get(`/chatbots/chatbot/${chatbotId}/identity/`);
  return response.data;
};

export const saveChatbotIdentity = async (chatbotId, payload) => {
  const response = await kyloAPI.post(`/chatbots/chatbot/${chatbotId}/identity/`, payload);
  return response.data;
};

// ── Conversations ────────────────────────────────────────────
export const listConversations = async (chatbotId) => {
  const response = await kyloAPI.get(`/chatbots/chatbots/${chatbotId}/conversations/`);
  return response.data;
};

// ── Embed / widget config ────────────────────────────────────
export const getEmbedConfig = async (chatbotId) => {
  const response = await kyloAPI.get(
    `/chatbots/chatbots/${chatbotId}/embed-code/`
  );
  return response.data;
};

export const updateWidgetConfig = async (chatbotId, config) => {
  const response = await kyloAPI.post(
    `/chatbots/chatbots/${chatbotId}/widget-config/`,
    config
  );
  return response.data;
};

export const regenerateEmbedToken = async (chatbotId) => {
  const response = await kyloAPI.post(
    `/chatbots/chatbots/${chatbotId}/regenerate-token/`
  );
  return response.data;
};

export const toggleEmbed = async (chatbotId, enabled) => {
  const payload = typeof enabled === "boolean" ? { enabled } : {};
  const response = await kyloAPI.post(
    `/chatbots/chatbots/${chatbotId}/toggle-embed/`,
    payload
  );
  return response.data;
};
