// src/services/sourcesService.js
// Knowledge sources — list, create (website crawl), delete, list pages.

import kyloAPI from "./apiClient";

const params = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ""));

// List sources for the authenticated user.
// Optional filters:
//   type    "website" | "document"
//   indexed true | false
//   chatbot <uuid>          scope to a single bot
export const listKnowledgeSources = async ({ type, indexed, chatbot } = {}) => {
  const response = await kyloAPI.get("/knowledgebase/knowledge-sources/", {
    params: params({ type, indexed, chatbot }),
  });
  return response.data;
};

// Retrieve / delete a single source.
export const getKnowledgeSource = async (sourceId) => {
  const response = await kyloAPI.get(`/knowledgebase/knowledge-sources/${sourceId}/`);
  return response.data;
};

export const deleteKnowledgeSource = async (sourceId) => {
  const response = await kyloAPI.delete(`/knowledgebase/knowledge-sources/${sourceId}/`);
  return response.data;
};

// Pages crawled under a website source.
export const listSourcePages = async (sourceId) => {
  const response = await kyloAPI.get(`/knowledgebase/knowledge-sources/${sourceId}/pages/`);
  return response.data;
};

// Create a website crawl knowledge source.
// payload: { base_url, max_pages?, max_depth?, title?, chatbot }
// `chatbot` is REQUIRED — every source belongs to exactly one bot.
export const createWebsiteCrawl = async (payload) => {
  const response = await kyloAPI.post("/knowledgebase/knowledge-sources/crawl/", payload);
  return response.data;
};

// Toggle is_active (or update title) on an existing source.
export const updateKnowledgeSource = async (sourceId, payload) => {
  const response = await kyloAPI.patch(
    `/knowledgebase/knowledge-sources/${sourceId}/`,
    payload,
  );
  return response.data;
};

// Re-crawl / refresh an existing website knowledge source.
// 202 → build queued; 409 → already building.
export const recrawlKnowledgeSource = async (sourceId) => {
  const response = await kyloAPI.post(
    `/knowledgebase/knowledge-sources/${sourceId}/recrawl/`,
  );
  return response.data;
};

// Create a pasted-text knowledge source for a specific bot.
// payload: { chatbot, content, title? }  — `chatbot` + `content` required.
// 201 → { knowledge_source, message }; 402 → limit reached; 400 → validation.
export const createTextSource = async ({ chatbot, content, title } = {}) => {
  if (!chatbot) throw new Error("createTextSource: 'chatbot' (bot id) is required");
  const response = await kyloAPI.post("/knowledgebase/knowledge-sources/text/", {
    chatbot, content, title,
  });
  return response.data;
};

// Edit a pasted-text source. payload: { title?, content? }.
// A content change re-indexes; 409 → still indexing.
export const updateTextSource = async (sourceId, { title, content } = {}) => {
  const response = await kyloAPI.patch(
    `/knowledgebase/knowledge-sources/${sourceId}/text/`,
    params({ title, content }),
  );
  return response.data;
};

// Upload a PDF / DOCX / TXT to create a document-typed knowledge source for
// a specific bot. `chatbot` is REQUIRED (uuid string). Response:
//   { knowledge_source: { ...with nested document + latest_job }, message }
// `onUploadProgress` is the standard axios callback (e.g. e => e.loaded/e.total).
export const uploadDocumentSource = async (file, { chatbot, title, onUploadProgress } = {}) => {
  if (!chatbot) {
    throw new Error("uploadDocumentSource: 'chatbot' (bot id) is required");
  }
  const formData = new FormData();
  formData.append("file", file);
  formData.append("chatbot", chatbot);
  if (title) formData.append("title", title);

  // Setting Content-Type to "multipart/form-data" (without a boundary) tells
  // axios to override the apiClient's default JSON header and let the browser
  // generate the boundary itself.
  const response = await kyloAPI.post(
    "/knowledgebase/knowledge-sources/upload-document/",
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
    },
  );
  return response.data;
};

// ── Library (account-wide sources, attach/detach) ─────────────────────────

// Every trained source in the account, with used-by agents. Pass `chatbot`
// to also get an `attached` flag per row (for the reuse picker).
export const listLibrary = async ({ chatbot } = {}) => {
  const response = await kyloAPI.get("/knowledgebase/knowledge-sources/library/", {
    params: params({ chatbot }),
  });
  return response.data?.sources || [];
};

// Attach an existing library source to a bot — instant, no retraining.
export const attachSource = async (sourceId, chatbotId) => {
  const response = await kyloAPI.post(
    `/knowledgebase/knowledge-sources/${sourceId}/attach/`,
    { chatbot_id: chatbotId },
  );
  return response.data;
};

// Detach from a bot — the source stays in the Library.
export const detachSource = async (sourceId, chatbotId) => {
  const response = await kyloAPI.post(
    `/knowledgebase/knowledge-sources/${sourceId}/detach/`,
    { chatbot_id: chatbotId },
  );
  return response.data;
};

// Per-attachment pause: mute a source for ONE bot without touching others.
export const setAttachmentActive = async (sourceId, chatbotId, isActive) => {
  const response = await kyloAPI.patch(
    `/knowledgebase/knowledge-sources/${sourceId}/attachment/`,
    { chatbot_id: chatbotId, is_active: isActive },
  );
  return response.data;
};
