// src/services/channelsService.js
// Meta (Messenger + Instagram + WhatsApp) channel connect + management.
import kyloAPI from "./apiClient";

// Is the Meta app configured server-side? Returns { configured, app_id, graph_version }.
export const getMetaAppConfig = async () => {
  const r = await kyloAPI.get("/chatbots/channels/meta/app-config/");
  return r.data;
};

// Exchange the Facebook-login user token; returns the user's Pages (+ linked IG).
export const listMetaPages = async (userAccessToken) => {
  const r = await kyloAPI.post("/chatbots/channels/meta/pages/", { user_access_token: userAccessToken });
  return r.data;
};

// Link a chosen Page (and/or its IG account) to an agent.
export const connectMetaPage = async ({ chatbotId, pageId, platforms }) => {
  const r = await kyloAPI.post("/chatbots/channels/meta/connect/", {
    chatbot_id: chatbotId, page_id: pageId, platforms,
  });
  return r.data;
};

// Connect a WhatsApp Business number (manual credentials v1).
// Returns { connected: [...], waba_subscribed } or throws with the API error.
export const connectWhatsApp = async ({ chatbotId, phoneNumberId, accessToken, wabaId }) => {
  const r = await kyloAPI.post("/chatbots/channels/whatsapp/connect/", {
    chatbot_id: chatbotId,
    phone_number_id: phoneNumberId,
    access_token: accessToken,
    waba_id: wabaId || "",
  });
  return r.data;
};

// Start the Google Calendar OAuth flow (Schedule-meetings skill).
// Returns { auth_url } — redirect the browser there; the backend callback
// sends the user back to /chatbots/<id>/skills?calendar=connected|error.
export const getGoogleCalendarAuthUrl = async (chatbotId) => {
  const r = await kyloAPI.get("/chatbots/channels/google-calendar/auth-url/", {
    params: { chatbot_id: chatbotId },
  });
  return r.data;
};

// List an agent's connected channels.
export const listChannels = async (chatbotId) => {
  const r = await kyloAPI.get("/chatbots/channels/", { params: { chatbot_id: chatbotId } });
  return r.data;
};

// Disconnect a channel.
export const disconnectChannel = async (id) => {
  const r = await kyloAPI.delete(`/chatbots/channels/${id}/disconnect/`);
  return r.data;
};
