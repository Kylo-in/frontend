// src/services/flowService.js
// Flow definitions, webhooks, leads, webhook logs.

import kyloAPI from "./apiClient";

const BASE = (chatbotId) => `/flows/chatbots/${chatbotId}`;

const flowService = {
  // ── Flow definition ──────────────────────────────────────
  getFlow:     (chatbotId)          => kyloAPI.get(`${BASE(chatbotId)}/flow/`),
  saveFlow:    (chatbotId, payload) => kyloAPI.post(`${BASE(chatbotId)}/flow/`, payload),
  updateFlow:  (chatbotId, payload) => kyloAPI.patch(`${BASE(chatbotId)}/flow/update/`, payload),
  toggleFlow:  (chatbotId)          => kyloAPI.post(`${BASE(chatbotId)}/flow/toggle/`),

  // ── Webhooks ─────────────────────────────────────────────
  getWebhooks:   (chatbotId)          => kyloAPI.get(`${BASE(chatbotId)}/webhooks/`),
  createWebhook: (chatbotId, payload) => kyloAPI.post(`${BASE(chatbotId)}/webhooks/`, payload),
  updateWebhook: (webhookId, payload) => kyloAPI.patch(`/flows/webhooks/${webhookId}/`, payload),
  deleteWebhook: (webhookId)          => kyloAPI.delete(`/flows/webhooks/${webhookId}/`),
  testWebhook:   (webhookId, testData) =>
    kyloAPI.post(`/flows/webhooks/${webhookId}/test/`, { test_data: testData }),

  // ── Leads ────────────────────────────────────────────────
  getLeads:   (chatbotId) => kyloAPI.get(`${BASE(chatbotId)}/leads/`),
  deleteLead: (leadId)    => kyloAPI.delete(`/flows/leads/${leadId}/`),

  // ── Webhook logs ─────────────────────────────────────────
  getWebhookLogs: (chatbotId) => kyloAPI.get(`${BASE(chatbotId)}/webhook-logs/`),
};

export default flowService;
