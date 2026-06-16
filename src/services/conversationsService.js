// src/services/conversationsService.js
// Conversation list + detail + messages.

import kyloAPI from "./apiClient";

// List conversations for a chatbot.
export const listConversationsForBot = async (chatbotId) => {
  const response = await kyloAPI.get(`/chatbots/chatbots/${chatbotId}/conversations/`);
  return response.data;
};

// Retrieve one conversation (includes nested messages via serializer).
export const getConversation = async (conversationId) => {
  const response = await kyloAPI.get(`/chatbots/conversations/${conversationId}/`);
  return response.data;
};

// List messages for a conversation (chronological).
export const listConversationMessages = async (conversationId) => {
  const response = await kyloAPI.get(`/chatbots/conversations/${conversationId}/messages/`);
  return response.data;
};

// Delete a conversation.
export const deleteConversation = async (conversationId) => {
  const response = await kyloAPI.delete(`/chatbots/conversations/${conversationId}/`);
  return response.data;
};

// Lightweight count for the sidebar badge. Returns { total, open, unread }.
export const fetchConversationCount = async () => {
  const response = await kyloAPI.get("/chatbots/conversations/count/");
  return response.data;
};

// Stamp a conversation as viewed so it drops out of the unread badge.
export const markConversationViewed = async (conversationId) => {
  const response = await kyloAPI.post(`/chatbots/conversations/${conversationId}/mark-viewed/`);
  return response.data;
};

// Owner-as-agent reply path. Only valid for bots whose bot_mode is
// 'ai_with_live_chat'; backend returns 403 otherwise.
// Sending a reply also auto-takes-over (pauses the AI) server-side.
export const sendAgentReply = async (conversationId, content) => {
  const response = await kyloAPI.post(
    `/chatbots/conversations/${conversationId}/reply/`,
    { content },
  );
  return response.data;
};

// Take over the conversation: pause the AI so it stops auto-replying.
// Returns { id, human_active, needs_human }.
export const takeOverConversation = async (conversationId) => {
  const response = await kyloAPI.post(
    `/chatbots/conversations/${conversationId}/take-over/`,
  );
  return response.data;
};

// Hand the conversation back to the AI (resume auto-replies).
export const handBackConversation = async (conversationId) => {
  const response = await kyloAPI.post(
    `/chatbots/conversations/${conversationId}/hand-back/`,
  );
  return response.data;
};

// Custom event the sidebar listens for to refresh its unread count
// immediately after a viewer interaction (no need to wait for polling).
export const CONVERSATION_VIEWED_EVENT = "kylo:conversation-viewed";
export const notifyConversationViewed = () => {
  window.dispatchEvent(new CustomEvent(CONVERSATION_VIEWED_EVENT));
};
